import type { Burger, Ingredients, NewBurger, Status } from '@/types'

const BASE_URL = import.meta.env.VITE_API_URL || 'http://localhost:3000'

export class ApiError extends Error {
  status: number

  constructor(message: string, status: number) {
    super(message)
    this.name = 'ApiError'
    this.status = status
  }
}

async function request<T>(path: string, options: RequestInit = {}): Promise<T> {
  let res: Response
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
  return res.json() as Promise<T>
}

export const api = {
  getIngredients: () => request<Ingredients>('/ingredients'),
  getStatus: () => request<Status[]>('/status'),
  getBurgers: () => request<Burger[]>('/burgers'),
  createBurger: (burger: NewBurger & { status: string }) =>
    request<Burger>('/burgers', { method: 'POST', body: JSON.stringify(burger) }),
  updateBurgerStatus: (id: number, status: string) =>
    request<Burger>(`/burgers/${id}`, { method: 'PATCH', body: JSON.stringify({ status }) }),
  deleteBurger: (id: number) => request<unknown>(`/burgers/${id}`, { method: 'DELETE' }),
}
