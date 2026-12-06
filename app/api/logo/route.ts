import { getEmpresa } from "@/lib/store"

export const dynamic = "force-dynamic"

export async function GET() {
  const { logo } = await getEmpresa()
  if (!logo) return new Response("Sin logo", { status: 404 })
  return new Response(Buffer.from(logo.base64, "base64"), {
    headers: {
      "Content-Type": logo.tipo,
      "X-Content-Type-Options": "nosniff",
      "Content-Security-Policy": "default-src 'none'; sandbox",
      "Cache-Control": "public, max-age=60",
    },
  })
}
