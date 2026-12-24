import type { Match } from '../lib/match'

interface Props {
  match: Match
  showScore: boolean
  inList: boolean
  onToggleList: () => void
}

export function RecipeCard({ match: { recipe, score, missing }, showScore, inList, onToggleList }: Props) {
  const titleId = `recipe-title-${recipe.id}`
  return (
    <article className="card flex flex-col gap-3">
      <header>
        <h3 id={titleId} className="text-lg font-semibold">
          {recipe.title}
        </h3>
        <p className="text-sm text-stone-600 dark:text-stone-400">
          {recipe.minutes} min · {recipe.servings} {recipe.servings === 1 ? 'porção' : 'porções'}
          {showScore && ` · você tem ${score}%`}
        </p>
      </header>

      {showScore && missing.length > 0 && (
        <p className="text-sm">Falta: {missing.map((i) => i.name).join(', ')}</p>
      )}

      <details>
        <summary className="cursor-pointer text-sm font-medium">Ver receita</summary>
        <ul className="mt-2 list-disc pl-5 text-sm">
          {recipe.ingredients.map((i) => (
            <li key={i.name}>
              {i.quantity} {i.unit} de {i.name}
            </li>
          ))}
        </ul>
        <ol className="mt-2 list-decimal pl-5 text-sm">
          {recipe.steps.map((step) => (
            <li key={step}>{step}</li>
          ))}
        </ol>
      </details>

      <button
        type="button"
        className="btn mt-auto self-start"
        aria-describedby={titleId}
        onClick={onToggleList}
      >
        {inList ? 'Tirar da lista' : 'Adicionar à lista de compras'}
      </button>
    </article>
  )
}
