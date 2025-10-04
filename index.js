// server/index.ts
import express2 from "express";

// server/routes.ts
import { createServer } from "http";

// server/storage.ts
import { randomUUID } from "crypto";
var MemStorage = class {
  users;
  files;
  analyses;
  constructor() {
    this.users = /* @__PURE__ */ new Map();
    this.files = /* @__PURE__ */ new Map();
    this.analyses = /* @__PURE__ */ new Map();
  }
  // User methods
  async getUser(id) {
    return this.users.get(id);
  }
  async getUserByUsername(username) {
    return Array.from(this.users.values()).find(
      (user) => user.username === username
    );
  }
  async createUser(insertUser) {
    const id = randomUUID();
    const user = { ...insertUser, id };
    this.users.set(id, user);
    return user;
  }
  // File methods
  async createFile(insertFile) {
    const id = randomUUID();
    const file = {
      ...insertFile,
      id,
      uploadedAt: /* @__PURE__ */ new Date()
    };
    this.files.set(id, file);
    return file;
  }
  async getFile(id) {
    return this.files.get(id);
  }
  async getFilesByIds(ids) {
    return ids.map((id) => this.files.get(id)).filter(Boolean);
  }
  async deleteFile(id) {
    return this.files.delete(id);
  }
  // Analysis methods
  async createAnalysis(insertAnalysis) {
    const id = randomUUID();
    const analysis = {
      ...insertAnalysis,
      id,
      createdAt: /* @__PURE__ */ new Date(),
      completedAt: null,
      result: insertAnalysis.result || null,
      processingTime: insertAnalysis.processingTime || null
    };
    this.analyses.set(id, analysis);
    return analysis;
  }
  async getAnalysis(id) {
    return this.analyses.get(id);
  }
  async updateAnalysis(id, updates) {
    const existing = this.analyses.get(id);
    if (!existing) return void 0;
    const updated = { ...existing, ...updates };
    if (updates.status === "completed" && !updated.completedAt) {
      updated.completedAt = /* @__PURE__ */ new Date();
    }
    this.analyses.set(id, updated);
    return updated;
  }
};
var storage = new MemStorage();

// server/routes.ts
import multer from "multer";

// shared/schema.ts
import { sql } from "drizzle-orm";
import { pgTable, text, varchar, timestamp, integer, jsonb } from "drizzle-orm/pg-core";
import { createInsertSchema } from "drizzle-zod";
var users = pgTable("users", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  username: text("username").notNull().unique(),
  password: text("password").notNull()
});
var uploadedFiles = pgTable("uploaded_files", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  name: text("name").notNull(),
  originalName: text("original_name").notNull(),
  size: integer("size").notNull(),
  type: text("type").notNull(),
  path: text("path").notNull(),
  uploadedAt: timestamp("uploaded_at").defaultNow().notNull()
});
var analysisReports = pgTable("analysis_reports", {
  id: varchar("id").primaryKey().default(sql`gen_random_uuid()`),
  fileIds: text("file_ids").array().notNull(),
  status: text("status").notNull(),
  // 'processing', 'completed', 'failed'
  result: jsonb("result"),
  processingTime: text("processing_time"),
  createdAt: timestamp("created_at").defaultNow().notNull(),
  completedAt: timestamp("completed_at")
});
var insertUserSchema = createInsertSchema(users).pick({
  username: true,
  password: true
});
var insertFileSchema = createInsertSchema(uploadedFiles).omit({
  id: true,
  uploadedAt: true
});
var insertAnalysisSchema = createInsertSchema(analysisReports).omit({
  id: true,
  createdAt: true,
  completedAt: true
});

// server/routes.ts
var upload = multer({
  dest: "uploads/",
  limits: {
    fileSize: 25 * 1024 * 1024
    // 25MB
  },
  fileFilter: (req, file, cb) => {
    const allowedTypes = ["application/pdf", "application/dwg", "application/dxf"];
    const allowedExtensions = [".pdf", ".dwg", ".dxf"];
    const isValidType = allowedTypes.includes(file.mimetype) || allowedExtensions.some((ext) => file.originalname.toLowerCase().endsWith(ext));
    if (isValidType) {
      cb(null, true);
    } else {
      cb(new Error("Invalid file type. Only PDF, DWG, and DXF files are allowed."));
    }
  }
});
async function registerRoutes(app2) {
  app2.post("/api/upload", upload.array("files", 10), async (req, res) => {
    try {
      if (!req.files || !Array.isArray(req.files)) {
        return res.status(400).json({ message: "No files uploaded" });
      }
      const uploadedFiles2 = [];
      for (const file of req.files) {
        const fileData = {
          name: file.filename,
          originalName: file.originalname,
          size: file.size,
          type: file.mimetype || "application/octet-stream",
          path: file.path
        };
        const validatedFile = insertFileSchema.parse(fileData);
        const savedFile = await storage.createFile(validatedFile);
        uploadedFiles2.push({
          id: savedFile.id,
          name: savedFile.originalName,
          size: savedFile.size,
          type: savedFile.type
        });
      }
      res.json({
        message: "Files uploaded successfully",
        files: uploadedFiles2
      });
    } catch (error) {
      console.error("Upload error:", error);
      res.status(500).json({
        message: error instanceof Error ? error.message : "Upload failed"
      });
    }
  });
  app2.post("/api/analyze", async (req, res) => {
    try {
      const { fileIds } = req.body;
      if (!Array.isArray(fileIds) || fileIds.length === 0) {
        return res.status(400).json({ message: "No file IDs provided" });
      }
      const files = await storage.getFilesByIds(fileIds);
      if (files.length !== fileIds.length) {
        return res.status(400).json({ message: "Some files not found" });
      }
      const analysisData = {
        fileIds,
        status: "processing",
        result: null,
        processingTime: null
      };
      const validatedAnalysis = insertAnalysisSchema.parse(analysisData);
      const analysis = await storage.createAnalysis(validatedAnalysis);
      setTimeout(async () => {
        const mockResult = {
          compliance: {
            zoning: "verified",
            fireSafety: "verified",
            adaCompliance: "verified",
            structural: "verified"
          },
          issues: [],
          recommendations: []
        };
        await storage.updateAnalysis(analysis.id, {
          status: "completed",
          result: mockResult,
          processingTime: "2-3 Business Days"
        });
      }, 2e3);
      res.json({
        id: analysis.id,
        status: "compliant",
        processingTime: "2-3 Business Days",
        reportUrl: `/api/reports/${analysis.id}`
      });
    } catch (error) {
      console.error("Analysis error:", error);
      res.status(500).json({
        message: error instanceof Error ? error.message : "Analysis failed"
      });
    }
  });
  app2.get("/api/reports/:id", async (req, res) => {
    try {
      const { id } = req.params;
      const analysis = await storage.getAnalysis(id);
      if (!analysis) {
        return res.status(404).json({ message: "Report not found" });
      }
      if (analysis.status !== "completed") {
        return res.status(202).json({
          message: "Analysis still processing",
          status: analysis.status
        });
      }
      res.json({
        id: analysis.id,
        status: analysis.status,
        result: analysis.result,
        processingTime: analysis.processingTime,
        createdAt: analysis.createdAt,
        completedAt: analysis.completedAt
      });
    } catch (error) {
      console.error("Report error:", error);
      res.status(500).json({
        message: error instanceof Error ? error.message : "Failed to get report"
      });
    }
  });
  const httpServer = createServer(app2);
  return httpServer;
}

// server/vite.ts
import express from "express";
import fs from "fs";
import path2 from "path";
import { createServer as createViteServer, createLogger } from "vite";

// vite.config.ts
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";
import path from "path";
import runtimeErrorOverlay from "@replit/vite-plugin-runtime-error-modal";
var vite_config_default = defineConfig({
  plugins: [
    react(),
    runtimeErrorOverlay(),
    ...process.env.NODE_ENV !== "production" && process.env.REPL_ID !== void 0 ? [
      await import("@replit/vite-plugin-cartographer").then(
        (m) => m.cartographer()
      ),
      await import("@replit/vite-plugin-dev-banner").then(
        (m) => m.devBanner()
      )
    ] : []
  ],
  resolve: {
    alias: {
      "@": path.resolve(import.meta.dirname, "client", "src"),
      "@shared": path.resolve(import.meta.dirname, "shared"),
      "@assets": path.resolve(import.meta.dirname, "attached_assets")
    }
  },
  root: path.resolve(import.meta.dirname, "client"),
  build: {
    outDir: path.resolve(import.meta.dirname, "dist/public"),
    emptyOutDir: true
  },
  server: {
    fs: {
      strict: true,
      deny: ["**/.*"]
    }
  }
});

// server/vite.ts
import { nanoid } from "nanoid";
var viteLogger = createLogger();
function log(message, source = "express") {
  const formattedTime = (/* @__PURE__ */ new Date()).toLocaleTimeString("en-US", {
    hour: "numeric",
    minute: "2-digit",
    second: "2-digit",
    hour12: true
  });
  console.log(`${formattedTime} [${source}] ${message}`);
}
async function setupVite(app2, server) {
  const serverOptions = {
    middlewareMode: true,
    hmr: { server },
    allowedHosts: true
  };
  const vite = await createViteServer({
    ...vite_config_default,
    configFile: false,
    customLogger: {
      ...viteLogger,
      error: (msg, options) => {
        viteLogger.error(msg, options);
        process.exit(1);
      }
    },
    server: serverOptions,
    appType: "custom"
  });
  app2.use(vite.middlewares);
  app2.use("*", async (req, res, next) => {
    const url = req.originalUrl;
    try {
      const clientTemplate = path2.resolve(
        import.meta.dirname,
        "..",
        "client",
        "index.html"
      );
      let template = await fs.promises.readFile(clientTemplate, "utf-8");
      template = template.replace(
        `src="/src/main.tsx"`,
        `src="/src/main.tsx?v=${nanoid()}"`
      );
      const page = await vite.transformIndexHtml(url, template);
      res.status(200).set({ "Content-Type": "text/html" }).end(page);
    } catch (e) {
      vite.ssrFixStacktrace(e);
      next(e);
    }
  });
}
function serveStatic(app2) {
  const distPath = path2.resolve(import.meta.dirname, "public");
  if (!fs.existsSync(distPath)) {
    throw new Error(
      `Could not find the build directory: ${distPath}, make sure to build the client first`
    );
  }
  app2.use(express.static(distPath));
  app2.use("*", (_req, res) => {
    res.sendFile(path2.resolve(distPath, "index.html"));
  });
}

// server/index.ts
var app = express2();
app.use(express2.json());
app.use(express2.urlencoded({ extended: false }));
app.use((req, res, next) => {
  const start = Date.now();
  const path3 = req.path;
  let capturedJsonResponse = void 0;
  const originalResJson = res.json;
  res.json = function(bodyJson, ...args) {
    capturedJsonResponse = bodyJson;
    return originalResJson.apply(res, [bodyJson, ...args]);
  };
  res.on("finish", () => {
    const duration = Date.now() - start;
    if (path3.startsWith("/api")) {
      let logLine = `${req.method} ${path3} ${res.statusCode} in ${duration}ms`;
      if (capturedJsonResponse) {
        logLine += ` :: ${JSON.stringify(capturedJsonResponse)}`;
      }
      if (logLine.length > 80) {
        logLine = logLine.slice(0, 79) + "\u2026";
      }
      log(logLine);
    }
  });
  next();
});
(async () => {
  const server = await registerRoutes(app);
  app.use((err, _req, res, _next) => {
    const status = err.status || err.statusCode || 500;
    const message = err.message || "Internal Server Error";
    res.status(status).json({ message });
    throw err;
  });
  if (app.get("env") === "development") {
    await setupVite(app, server);
  } else {
    serveStatic(app);
  }
  const port = parseInt(process.env.PORT || "5000", 10);
  server.listen({
    port,
    host: "0.0.0.0",
    reusePort: true
  }, () => {
    log(`serving on port ${port}`);
  });
})();
