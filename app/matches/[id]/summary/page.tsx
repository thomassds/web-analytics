import { MatchSummaryView } from './MatchSummaryView';

/** Rota /matches/[id]/summary — casca fina; o Next só aceita `params` aqui. */
export default function MatchSummaryPage({
  params,
}: {
  params: { id: string };
}) {
  return <MatchSummaryView id={params.id} />;
}
