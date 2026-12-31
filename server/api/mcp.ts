import { WebStandardStreamableHTTPServerTransport } from '@modelcontextprotocol/sdk/server/webStandardStreamableHttp.js'
import { createMcpServer } from '../services/mcp'

/** Endpoint MCP tanpa sesi: setiap permintaan membawa token dan dilayani server baru. */
export default publicApi(async (event, db) => {
  const access = tokenAccess(event, db)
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
