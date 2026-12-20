export interface Ingredient {
  id: number
  type: string
}

export interface Ingredients {
  breads: Ingredient[]
  meats: Ingredient[]
  optionals: Ingredient[]
}

export type Status = Ingredient

export interface NewBurger {
  name: string
  bread: string
  meat: string
  optionals: string[]
}

export interface Burger extends NewBurger {
  id: number
  status: string
}
