// URL publica do backend: nunca coloque a senha do MySQL aqui.
const BASE_URL = (process.env.EXPO_PUBLIC_API_URL || 'http://localhost:3001').replace(/\/$/, '');

export async function api<T>(rota: string, opcoes: RequestInit = {}, token?: string | null): Promise<T> {
  let resposta: Response;
  try {
    resposta = await fetch(`${BASE_URL}/api${rota}`, {
      ...opcoes,
      headers: {
        'Content-Type': 'application/json',
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...opcoes.headers,
      },
    });
  } catch {
    throw new Error(`Não foi possível acessar o servidor (${BASE_URL}). Verifique se a API está rodando e se o IP está correto.`);
  }
  let dados: any = {};
  try { dados = await resposta.json(); } catch { /* resposta vazia */ }
  if (!resposta.ok) throw new Error(dados.erro || `Erro do servidor (${resposta.status}).`);
  return dados as T;
}

// Constrói a URL da foto servida pela API, inclusive no Expo Go com IP local.
export function imagemUrl(caminho?: string | null): string | null {
  if (!caminho) return null;
  return caminho.startsWith('/') ? `${BASE_URL}${caminho}` : caminho;
}
