import { WebStandardStreamableHTTPServerTransport } from '@modelcontextprotocol/sdk/server/webStandardStreamableHttp.js'
import { createMcpServer } from '../services/mcp'
import { getTokenUser } from '../services/tokens'

/** Endpoint MCP tanpa sesi: setiap permintaan membawa token dan dilayani server baru. */
export default publicApi(async (event, db) => {
  const token = /^Bearer (\S+)$/i.exec(getHeader(event, 'authorization') ?? '')?.[1]
  const access = token ? getTokenUser(db, token) : null
  if (!access) {
    setHeader(event, 'WWW-Authenticate', 'Bearer')
    throw new AppError(401, 'Token tidak valid atau sudah dicabut')
  }
  if (event.method !== 'POST') {
    setHeader(event, 'Allow', 'POST')
    throw new AppError(405, 'Gunakan POST')
  }
  const server = createMcpServer(db, access.user, access.canWrite)
  const transport = new WebStandardStreamableHTTPServerTransport({ sessionIdGenerator: undefined, enableJsonResponse: true })
  await server.connect(transport)
  try {
    return await transport.handleRequest(toWebRequest(event))
  } finally {
    await server.close()
  }
})
