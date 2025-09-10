import express from "express";
import axios from "axios";
import cors from "cors";
import morgan from "morgan";

const app = express();
const PORT = process.env.PORT || 3002;
const API_BASE = "https://rickandmortyapi.com/api";

app.use(cors());
app.use(express.json());
app.use(morgan("dev"));

/**
 * Rota raiz
 * Exibe mensagem de boas-vindas.
 */
app.get("/", (req, res) => {
  res.type("text/plain").send("Bem-vindo à minha API Rick and Morty");
});

/**
 * GET /personagens
 * Lista personagens da API oficial.
 * Suporta paginação via ?page=1 (compatível com a API original)
 * Ex.: /personagens?page=2
 */
app.get("/personagens", async (req, res) => {
  try {
    const page = req.query.page ? Number(req.query.page) : 1;
    const url = `${API_BASE}/character?page=${page}`;
    const { data } = await axios.get(url, { timeout: 10000 });
    res.json(data);
  } catch (err) {
    handleAxiosError(err, res);
  }
});

/**
 * GET /personagem/:id
 * Retorna um único personagem pelo ID.
 * Ex.: /personagem/3
 */
app.get("/personagem/:id", async (req, res) => {
  try {
    const { id } = req.params;
    if (!/^\d+$/.test(id)) {
      return res.status(400).json({ error: "ID inválido. Use um número inteiro." });
    }

    const url = `${API_BASE}/character/${id}`;
    const { data } = await axios.get(url, { timeout: 10000 });
    res.json(data);
  } catch (err) {
    handleAxiosError(err, res);
  }
});

/**
 * GET /multiplospersonagens/:ids
 * Retorna vários personagens. Aceita "1,2,3" ou "[1,2,3]".
 * Ex.: /multiplospersonagens/1,2,3
 *     /multiplospersonagens/[1,2,3]
 * Também aceita query string: /multiplospersonagens?ids=1,2,3
 */
app.get("/multiplospersonagens/:ids?", async (req, res) => {
  try {
    let ids = req.params.ids || req.query.ids;

    if (!ids) {
      return res.status(400).json({
        error:
          "Informe os IDs. Exemplos: /multiplospersonagens/1,2,3 ou /multiplospersonagens?ids=1,2,3"
      });
    }

    // Permite formato com colchetes “[1,2,3]” ou apenas “1,2,3”
    ids = ids.toString().trim();
    if (ids.startsWith("[") && ids.endsWith("]")) {
      ids = ids.slice(1, -1);
    }

    // valida ids -> apenas números e vírgulas
    if (!/^\d+(,\d+)*$/.test(ids)) {
      return res.status(400).json({
        error:
          "Formato de IDs inválido. Use números separados por vírgula. Ex.: 1,2,3 ou [1,2,3]"
      });
    }

    const url = `${API_BASE}/character/[${ids}]`;
    const { data } = await axios.get(url, { timeout: 10000 });

    // A API retorna um objeto quando é 1 ID, e array quando são vários.
    // Como aqui é “múltiplos”, vamos garantir array.
    const result = Array.isArray(data) ? data : [data];
    res.json(result);
  } catch (err) {
    handleAxiosError(err, res);
  }
});

/**
 * Middleware 404 para rotas inexistentes
 */
app.use((req, res) => {
  res.status(404).json({ error: "Rota não encontrada." });
});

/**
 * Função utilitária para padronizar erros vindos do axios
 */
function handleAxiosError(err, res) {
  if (err.response) {
    // Erro da API externa
    const status = err.response.status || 500;
    return res.status(status).json({
      error: "Erro ao consultar a API Rick and Morty.",
      statusCode: status,
      details: err.response.data
    });
  }
  if (err.code === "ECONNABORTED") {
    return res.status(504).json({ error: "Timeout ao consultar a API externa." });
  }
  return res.status(500).json({ error: "Erro interno do servidor.", details: err.message });
}

app.listen(PORT, () => {
  console.log(`✅ API rodando em http://localhost:${PORT}`);
});
