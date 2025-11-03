import { createYoga } from "graphql-yoga"
import { typeDefs } from "@/lib/graphql-schema"
import { resolvers } from "@/lib/resolvers"

const { handleRequest } = createYoga({
  schema: {
    typeDefs,
    resolvers,
  },
  fetchAPI: { Response },
})

export const POST = handleRequest
export const GET = handleRequest
