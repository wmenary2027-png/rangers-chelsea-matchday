/** Major worldwide leagues available via ESPN's public scoreboard and standings feeds. */
export interface League {
  slug: string;
  name: string;
  country: string;
}

export const leagues: League[] = [
  { slug: "eng.1", name: "Premier League", country: "England" },
  { slug: "sco.1", name: "Scottish Premiership", country: "Scotland" },
  { slug: "esp.1", name: "La Liga", country: "Spain" },
  { slug: "ita.1", name: "Serie A", country: "Italy" },
  { slug: "ger.1", name: "Bundesliga", country: "Germany" },
  { slug: "fra.1", name: "Ligue 1", country: "France" },
  { slug: "ned.1", name: "Eredivisie", country: "Netherlands" },
  { slug: "por.1", name: "Primeira Liga", country: "Portugal" },
  { slug: "bel.1", name: "Pro League", country: "Belgium" },
  { slug: "tur.1", name: "Süper Lig", country: "Turkey" },
  { slug: "usa.1", name: "MLS", country: "USA" },
  { slug: "mex.1", name: "Liga MX", country: "Mexico" },
  { slug: "bra.1", name: "Brasileirão", country: "Brazil" },
  { slug: "arg.1", name: "Liga Profesional", country: "Argentina" },
  { slug: "uefa.champions", name: "Champions League", country: "Europe" },
  { slug: "uefa.europa", name: "Europa League", country: "Europe" },
  { slug: "uefa.conference", name: "Conference League", country: "Europe" },
];

export function scoreboardUrl(slug: string): string {
  return `https://site.api.espn.com/apis/site/v2/sports/soccer/${slug}/scoreboard`;
}

export function standingsUrl(slug: string): string {
  return `https://site.api.espn.com/apis/v2/sports/soccer/${slug}/standings`;
}

export function teamScheduleUrl(slug: string, teamId: string): string {
  return `https://site.api.espn.com/apis/site/v2/sports/soccer/${slug}/teams/${teamId}/schedule`;
}
