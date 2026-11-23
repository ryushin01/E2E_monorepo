import { mustGetMutator, mustGetQuery } from "@rocicorp/zero";
import { handleMutateRequest, handleQueryRequest } from "@rocicorp/zero/server";
import { zeroPostgresJS } from "@rocicorp/zero/server/adapters/postgresjs";
import { createServer } from "node:http";

import { mutators } from "./mutators";
import { queries } from "./queries";
import { schema } from "./schema";

/**
 * zero-cache가 부르는 질의·변경 API(로컬 개발용). `ZERO_QUERY_URL`·`ZERO_MUTATE_URL`이 이 서버를 가리킵니다.
 * 접속 정보는 docker-compose.zero.yml의 데모 전용 값이며 운영 비밀값이 아닙니다.
 */
const dbUrl = process.env["ZERO_UPSTREAM_DB"] ?? "postgres://e2e:e2e-demo@localhost:5433/e2e_zero";
const dbProvider = zeroPostgresJS(schema, dbUrl);
const port = Number(process.env["ZERO_API_PORT"] ?? 4849);

const server = createServer(async (req, res) => {
  const chunks: Buffer[] = [];
  for await (const chunk of req) chunks.push(Buffer.from(chunk));
  const url = `http://localhost:${port}${req.url ?? "/"}`;
  const request = new Request(url, {
    method: req.method ?? "GET",
    headers: Object.fromEntries(
      Object.entries(req.headers).flatMap(([k, v]) => (typeof v === "string" ? [[k, v]] : [])),
    ),
    ...(req.method === "POST" ? { body: Buffer.concat(chunks) } : {}),
  });
  try {
    let result: unknown;
    if (req.url?.startsWith("/api/zero/query")) {
      result = await handleQueryRequest({
        handler: (name, args) => mustGetQuery(queries, name).fn({ args, ctx: undefined }),
        schema,
        request,
        userID: "demo",
      });
    } else if (req.url?.startsWith("/api/zero/mutate")) {
      result = await handleMutateRequest({
        dbProvider,
        handler: (transact) =>
          transact((tx, name, args) =>
            mustGetMutator(mutators, name).fn({ args, tx, ctx: undefined }),
          ),
        request,
        userID: "demo",
      });
    } else {
      res.writeHead(404).end();
      return;
    }
    res.writeHead(200, { "content-type": "application/json" }).end(JSON.stringify(result));
  } catch (error) {
    console.error(error);
    res.writeHead(500).end(String(error));
  }
});
server.listen(port, () => console.log(`zero api on :${port}`));
