const BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000'

export class ApiError extends Error {
  constructor(message, status) {
    super(message)
    this.name = 'ApiError'
    this.status = status
  }
}

async function request(path, options = {}) {
  let res
  try {
    res = await fetch(`${BASE_URL}${path}`, {
      headers: { 'Content-Type': 'application/json' },
      ...options,
    })
  } catch {
    throw new ApiError('Não foi possível conectar ao servidor.', 0)
  }
  if (!res.ok) {
    throw new ApiError(`Erro ${res.status} ao acessar ${path}`, res.status)
  }
  return res.json()
}

export const api = {
  getIngredients: () => request('/ingredients'),
  getStatus: () => request('/status'),
  getBurgers: () => request('/burgers'),
  createBurger: (burger) =>
    request('/burgers', { method: 'POST', body: JSON.stringify(burger) }),
  updateBurgerStatus: (id, status) =>
    request(`/burgers/${id}`, { method: 'PATCH', body: JSON.stringify({ status }) }),
  deleteBurger: (id) => request(`/burgers/${id}`, { method: 'DELETE' }),
}
