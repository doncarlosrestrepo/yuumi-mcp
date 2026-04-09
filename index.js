const { Server } = require("@modelcontextprotocol/sdk/server/index.js");
const { StdioServerTransport } = require("@modelcontextprotocol/sdk/server/stdio.js");
const { CallToolRequestSchema, ListToolsRequestSchema } = require("@modelcontextprotocol/sdk/types.js");
const axios = require("axios");
const express = require("express");

const AGENT_ID = "2b33a688-9ae1-49eb-8592-6073b2a309d9";
const SECRET_KEY = "a6de71fb-af3f-464b-91b6-09cad00b2af0";
const BASE_URL = "https://integrations.yaami.co/api/cloai";

let authToken = null;

async function getToken() {
  if (authToken) return authToken;
  const res = await axios.post(BASE_URL + "/auth", {
    agent_id: AGENT_ID,
    secret_key: SECRET_KEY
  });
  authToken = res.data.token;
  return authToken;
}

async function apiCall(endpoint, data) {
  const token = await getToken();
  const res = await axios.post(BASE_URL + "/" + endpoint, data, {
    headers: { Authorization: "Bearer " + token }
  });
  return res.data;
}

const app = express();
app.get("/", (req, res) => res.send("Yuumi MCP server corriendo"));
app.listen(process.env.PORT || 3000);

const server = new Server({ name: "yuumi-mcp", version: "1.0.0" }, { capabilities: { tools: {} } });

server.setRequestHandler(ListToolsRequestSchema, async () => ({
  tools: [
    { name: "get_stores", description: "Obtiene las tiendas disponibles", inputSchema: { type: "object", properties: {} } },
    { name: "get_menu", description: "Obtiene el menu", inputSchema: { type: "object", properties: {} } }
  ]
}));

server.setRequestHandler(CallToolRequestSchema, async (request) => {
  const { name } = request.params;
  try {
    let data;
    if (name === "get_stores") {
      data = await apiCall("available-stores", { agent_id: AGENT_ID });
    } else if (name === "get_menu") {
      data = await apiCall("menu", { agent_id: AGENT_ID });
    } else {
      throw new Error("Herramienta desconocida: " + name);
    }
    return { content: [{ type: "text", text: JSON.stringify(data, null, 2) }] };
  } catch (error) {
    return { content: [{ type: "text", text: "Error: " + (error.response ? JSON.stringify(error.response.data) : error.message) }], isError: true };
  }
});

async function main() {
  const transport = new StdioServerTransport();
  await server.connect(transport);
}

main();
