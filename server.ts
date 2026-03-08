import express from "express";
import { createServer as createViteServer } from "vite";
import tls from "tls";
import https from "https";

async function startServer() {
  const app = express();
  const PORT = 3000;

  app.use(express.json());

  // API routes
  app.post("/api/scan", async (req, res) => {
    const { domain } = req.body;
    if (!domain) {
      return res.status(400).json({ error: "Domain is required" });
    }

    try {
      const hostWithPort = domain.replace(/^https?:\/\//, "").split("/")[0];
      const [hostname, portStr] = hostWithPort.split(":");
      const port = portStr ? parseInt(portStr, 10) : 443;
      
      const scanResult = await new Promise((resolve, reject) => {
        const socket = tls.connect(
          port,
          hostname,
          {
            servername: hostname,
            rejectUnauthorized: false,
          },
          () => {
            const cert = socket.getPeerCertificate(true);
            const protocol = socket.getProtocol();
            const cipher = socket.getCipher();
            const ephem = socket.getEphemeralKeyInfo();

            socket.end();

            resolve({
              hostname,
              protocol,
              cipher,
              ephem,
              cert: {
                subject: cert.subject,
                issuer: cert.issuer,
                valid_from: cert.valid_from,
                valid_to: cert.valid_to,
                fingerprint: cert.fingerprint,
                pubkeyAlgorithm: cert.pubkeyAlgorithm,
                bits: cert.bits,
              },
            });
          }
        );

        socket.on("error", (err) => {
          reject(err);
        });
        
        // Timeout after 10 seconds
        socket.setTimeout(10000, () => {
          socket.destroy();
          reject(new Error("Connection timeout"));
        });
      });

      res.json(scanResult);
    } catch (error: any) {
      let errorMessage = "Failed to scan domain";
      if (error.code === "ENOTFOUND") {
        errorMessage = `DNS resolution failed. Please check the domain name.`;
      } else if (error.code === "ECONNREFUSED") {
        errorMessage = `Connection refused. The server might be down or not accepting TLS connections on the specified port.`;
      } else if (error.code === "ETIMEDOUT" || error.message === "Connection timeout") {
        errorMessage = `Connection timed out. The server might be unreachable or blocking the request.`;
      } else if (error.code === "ECONNRESET") {
        errorMessage = `Connection reset. The server abruptly closed the connection.`;
      } else if (error.message) {
        errorMessage = error.message;
      }
      res.status(500).json({ error: errorMessage });
    }
  });

  // Vite middleware for development
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    app.use(express.static("dist"));
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer();
