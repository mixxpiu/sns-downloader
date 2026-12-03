import fs from "node:fs"
import { resolve } from "node:path"
import tailwindcss from "@tailwindcss/vite"
import react from "@vitejs/plugin-react"
import { defineConfig, loadEnv, type Plugin } from "vite"
import extractHandler from "./api/extract.ts"
import proxyHandler from "./api/proxy.ts"

function mountApiRoute(
  server: import("vite").ViteDevServer,
  route: string,
  handler: (
    req: import("node:http").IncomingMessage,
    res: import("node:http").ServerResponse
  ) => Promise<void>
) {
  server.middlewares.use(route, (req, res, next) => {
    if (req.method !== "GET" && req.method !== "HEAD") {
      next()
      return
    }
    void handler(req, res).catch((err) => {
      if (!res.writableEnded) {
        res.statusCode = 500
        res.setHeader("Content-Type", "application/json; charset=utf-8")
        res.end(
          JSON.stringify({
            success: false,
            error: err instanceof Error ? err.message : "Internal server error",
          })
        )
      }
    })
  })
}

function localApiPlugin(): Plugin {
  return {
    name: "local-sns-api",
    configureServer(server) {
      mountApiRoute(server, "/api/extract", extractHandler)
      mountApiRoute(server, "/api/proxy", proxyHandler)
    },
  }
}

const VENDOR_REACT_REGEX =
  /[\\/]node_modules[\\/](react|react-dom|scheduler)[\\/]/
const LAZY_UI_SDK_REGEX =
  /@ui-sdk[\\/](?:react[\\/]dist[\\/](?:alert-dialog|dialog|dialog-parts|field|password-input|textarea)\.js|core[\\/]dist[\\/]components[\\/](?:dialog|field|password-input)[\\/])/

const DEFAULT_SITE_URL = "https://sns.enmixx.com"

// https://vite.dev/config/
export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), "")
  const siteUrl = (env.VITE_SITE_URL || DEFAULT_SITE_URL).replace(/\/+$/, "")

  return {
    plugins: [
      react(),
      tailwindcss(),
      localApiPlugin(),
      {
        name: "generate-seo-files",
        transformIndexHtml(html) {
          if (siteUrl === DEFAULT_SITE_URL) return html
          return html.replaceAll(DEFAULT_SITE_URL, siteUrl)
        },
        writeBundle() {
          const robotsTxt = [
            "User-agent: *",
            "Allow: /",
            "Disallow: /api/",
            "",
            `Sitemap: ${siteUrl}/sitemap.xml`,
            "",
          ].join("\n")

          const lastmod = new Date().toISOString().split("T")[0]
          const sitemapXml = [
            '<?xml version="1.0" encoding="UTF-8"?>',
            '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
            "  <url>",
            `    <loc>${siteUrl}/</loc>`,
            `    <lastmod>${lastmod}</lastmod>`,
            "    <changefreq>weekly</changefreq>",
            "    <priority>1.0</priority>",
            "  </url>",
            "</urlset>",
            "",
          ].join("\n")

          fs.writeFileSync(
            resolve(import.meta.dirname, "dist/robots.txt"),
            robotsTxt
          )
          fs.writeFileSync(
            resolve(import.meta.dirname, "dist/sitemap.xml"),
            sitemapXml
          )
        },
      },
    ],
    resolve: {
      alias: {
        "@": resolve(import.meta.dirname, "./src"),
      },
    },
    build: {
      rollupOptions: {
        output: {
          manualChunks(id) {
            if (id.includes("node_modules")) {
              if (VENDOR_REACT_REGEX.test(id)) return "vendor"
              if (
                !LAZY_UI_SDK_REGEX.test(id) &&
                (id.includes("@ui-sdk/") ||
                  id.includes("@tanstack/react-query"))
              ) {
                return "ui"
              }
            }
          },
        },
      },
    },
  }
})
