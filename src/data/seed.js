// Dados iniciais do app (antes vinham do json-server)
export const ingredients = {
  "breads": [
    {
      "id": 1,
      "type": "Italiano Branco"
    },
    {
      "id": 2,
      "type": "3 Queijos"
    },
    {
      "id": 3,
      "type": "Parmesão e Orégano"
    },
    {
      "id": 4,
      "type": "Integral"
    },
    {
      "id": 5,
      "type": "Pão Australiano"
    }
  ],
  "meats": [
    {
      "id": 1,
      "type": "Maminha"
    },
    {
      "id": 2,
      "type": "Alcatra"
    },
    {
      "id": 3,
      "type": "Picanha"
    },
    {
      "id": 4,
      "type": "Veggie burger"
    }
  ],
  "optionals": [
    {
      "id": 1,
      "type": "Bacon"
    },
    {
      "id": 2,
      "type": "Cheddar"
    },
    {
      "id": 3,
      "type": "Salame"
    },
    {
      "id": 4,
      "type": "Tomate"
    },
    {
      "id": 5,
      "type": "Cebola roxa"
    },
    {
      "id": 6,
      "type": "Pepino"
    }
  ]
}

export const status = [
  {
    "id": 1,
    "type": "Solicitado"
  },
  {
    "id": 2,
    "type": "Em produção"
  },
  {
    "id": 3,
    "type": "Finalizado"
  }
]

export const seedBurgers = [
  {
    "name": "Cliente Exemplo",
    "meat": "Alcatra",
    "bread": "Italiano Branco",
    "optionals": [
      "Bacon",
      "Tomate"
    ],
    "status": "Finalizado",
    "id": 1
  },
  {
    "name": "Reflix",
    "meat": "Picanha",
    "bread": "Parmesão e Orégano",
    "optionals": [
      "Bacon",
      "Salame",
      "Cheddar"
    ],
    "status": "Em produção",
    "id": 4
  },
  {
    "name": "Pedro",
    "meat": "Picanha",
    "bread": "3 Queijos",
    "optionals": [
      "Bacon",
      "Pepino"
    ],
    "status": "Solicitado",
    "id": 9
  },
  {
    "name": "Cliente Exemplo",
    "meat": "Alcatra",
    "bread": "Pão Australiano",
    "optionals": [
      "Bacon",
      "Tomate",
      "Cheddar"
    ],
    "status": "Solicitado",
    "id": 10
  }
]
