import { RecipeCard } from './components/RecipeCard'
import data from './data/recipes.json'
import { matchRecipes } from './lib/match'
import { buildShoppingList } from './lib/shoppingList'
import type { Recipe } from './types'
import { useStoredList } from './useStoredList'

const recipes: Recipe[] = data
const allIngredients = [...new Set(recipes.flatMap((r) => r.ingredients.map((i) => i.name)))].sort((a, b) =>
  a.localeCompare(b, 'pt-BR'),
)

export default function App() {
  const [have, toggleHave, clearHave] = useStoredList('livro-receita:pantry')
  const [selected, toggleSelected, clearSelected] = useStoredList('livro-receita:list')

  const matches = matchRecipes(
    recipes,
    have.map((name) => ({ name, state: 'ok' as const })),
  )
  const chosen = recipes.filter((r) => selected.includes(r.id))
  const shopping = buildShoppingList(chosen, have)

  return (
    <main className="mx-auto max-w-5xl space-y-8 px-4 py-8">
      <header>
        <h1 className="text-3xl font-bold">Livro de Receitas</h1>
        <p className="mt-1">Marque o que você tem em casa e veja o que dá para cozinhar.</p>
      </header>

      <fieldset className="card">
        <legend className="px-1 font-semibold">Ingredientes que tenho</legend>
        <div className="flex flex-wrap gap-2">
          {allIngredients.map((name) => (
            <label
              key={name}
              className="flex cursor-pointer items-center gap-1.5 rounded-full border border-orange-200 px-3 py-1 text-sm dark:border-stone-700"
            >
              <input type="checkbox" checked={have.includes(name)} onChange={() => toggleHave(name)} />
              {name}
            </label>
          ))}
        </div>
        {have.length > 0 && (
          <button type="button" className="btn mt-3" onClick={clearHave}>
            Limpar ingredientes ({have.length})
          </button>
        )}
      </fieldset>

      <section aria-labelledby="recipes-title">
        <h2 id="recipes-title" className="mb-3 text-xl font-semibold">
          Receitas ({matches.length})
        </h2>
        <p role="status" className="sr-only">
          {matches.length === 1 ? '1 receita encontrada' : `${matches.length} receitas encontradas`}
        </p>
        {matches.length === 0 && <p>Nenhuma receita usa esses ingredientes.</p>}
        <div className="grid items-start gap-4 sm:grid-cols-2 lg:grid-cols-3">
          {matches.map((match) => (
            <RecipeCard
              key={match.recipe.id}
              match={match}
              showScore={have.length > 0}
              inList={selected.includes(match.recipe.id)}
              onToggleList={() => toggleSelected(match.recipe.id)}
            />
          ))}
        </div>
      </section>

      <section aria-labelledby="list-title" className="card">
        <h2 id="list-title" className="text-xl font-semibold">
          Lista de compras
        </h2>
        {chosen.length === 0 ? (
          <p className="mt-2 text-sm">Adicione uma receita para montar a lista.</p>
        ) : (
          <>
            <p className="mt-2 text-sm">Para: {chosen.map((r) => r.title).join(', ')}</p>
            <button type="button" className="btn mt-2" onClick={clearSelected}>
              Esvaziar lista
            </button>
            {shopping.length === 0 ? (
              <p className="mt-2">Você já tem tudo.</p>
            ) : (
              <ul className="mt-2 list-disc pl-5">
                {shopping.map((i) => (
                  <li key={`${i.name}|${i.unit}`}>
                    {i.quantity} {i.unit} de {i.name}
                  </li>
                ))}
              </ul>
            )}
          </>
        )}
      </section>
    </main>
  )
}
