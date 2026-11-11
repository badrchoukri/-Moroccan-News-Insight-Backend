import type {
  Cluster, ClusterDetail, ClusterResponse, StatsData, AuthResponse,
  DailyBriefingData, PublisherNews, LanguageSplit,
} from './api'

// Enable mock data by default for demo purposes
// In production, set VITE_USE_MOCK_DATA=false to use real API
export const USE_MOCK_DATA = import.meta.env.VITE_USE_MOCK_DATA !== 'false'

const MOCK_CLUSTERS: Cluster[] = [
  {
    cluster_id: 1,
    topic_label: 'Politique',
    headline: 'Le gouvernement annonce de nouvelles reformes fiscales pour 2025',
    article_count: 5,
    sources: ['Le360', 'Hespress', '2M', 'L\'Economiste', 'Aujourd\'hui'],
    ai_summary: 'Le conseil de gouvernement a adopte un projet de loi visant a reformer le systeme fiscal marocain. Les mesures principales incluent une baisse de l\'impot sur les societes, de nouvelles tranches pour l\'impot sur le revenu, et des incitations fiscales pour les entreprises innovantes. Ces reformes s\'inscrivent dans la vision de modernisation economique du pays.',
    model_used: 'gpt-4o',
    article_count_at_summary: 5,
    image_url: '/images/cluster-1.jpg',
    published_at: new Date(Date.now() - 2 * 3600000).toISOString(),
  },
  {
    cluster_id: 2,
    topic_label: 'Sport',
    headline: 'Le Wydad de Casablanca remporte le derby face au Raja',
    article_count: 4,
    sources: ['Arryadia', 'Hespress', 'Le360', 'Marocains du Monde'],
    ai_summary: 'Dans un match electrique au Stade Mohammed V, le Wydad Athletic Club s\'est impose 2-1 face au Raja Club Athletic. Les buts ont ete marques par El Kaabi (23\') et Moutouali (67\') pour le Wydad, tandis que le Raja a reduit le score grace a Hadraf (81\'). Cette victoire permet au Wydad de consolider sa place de leader du championnat.',
    model_used: 'gpt-4o',
    article_count_at_summary: 4,
    image_url: '/images/cluster-2.jpg',
    published_at: new Date(Date.now() - 4 * 3600000).toISOString(),
  },
  {
    cluster_id: 3,
    topic_label: 'Economie',
    headline: 'Les investissements etrangers au Maroc atteignent un record historique',
    article_count: 6,
    sources: ['L\'Economiste', 'Les Echos', 'Hespress', 'TelQuel', 'Le360', 'Aujourd\'hui'],
    ai_summary: 'Les flux d\'investissements etrangers directs (IED) au Maroc ont atteint 32,5 milliards de dirhams en 2024, en hausse de 28% par rapport a l\'annee precedente. Cette performance historique est portee par les secteurs de l\'automobile, des energies renouvelables et du numerique. L\'Agence marocaine de developpement des investissements a confirme une trentaine de projets majeurs pour 2025.',
    model_used: 'gpt-4o',
    article_count_at_summary: 6,
    image_url: '/images/cluster-3.jpg',
    published_at: new Date(Date.now() - 6 * 3600000).toISOString(),
  },
  {
    cluster_id: 4,
    topic_label: 'Technologie',
    headline: 'Le Maroc inaugure son premier data center souverain a Rabat',
    article_count: 4,
    sources: ['Hespress', 'L\'Economiste', 'TelQuel', 'Le360'],
    ai_summary: 'Le gouvernement marocain a inaugure le premier data center souverain du pays, situe a la technopole de Rabat. Cette infrastructure de 12 000 m2 represente un investissement de 850 millions de dirhams et vise a heberger les donnees sensibles de l\'administration publique. Le centre respecte les normes Tier III et fonctionne avec 60% d\'energies renouvelables.',
    model_used: 'gpt-4o',
    article_count_at_summary: 4,
    image_url: '/images/cluster-4.jpg',
    published_at: new Date(Date.now() - 8 * 3600000).toISOString(),
  },
  {
    cluster_id: 5,
    topic_label: 'Culture',
    headline: 'Le Festival Gnaoua d\'Essaouira revient pour sa 25e edition',
    article_count: 5,
    sources: ['Hespress', 'Le360', 'TelQuel', 'Marocains du Monde', 'Aujourd\'hui'],
    ai_summary: 'La 25e edition du Festival des musiques du monde Gnaoua et musiques du monde d\'Essaouira se tiendra du 19 au 22 juin 2025. Cette edition anniversaire promet une programmation exceptionnelle avec la presence de maalem legendaires et d\'artistes internationaux. Plus de 500 000 visiteurs sont attendus pour cet evenement phare du patrimoine culturel marocain.',
    model_used: 'gpt-4o',
    article_count_at_summary: 5,
    image_url: '/images/cluster-5.jpg',
    published_at: new Date(Date.now() - 10 * 3600000).toISOString(),
  },
  {
    cluster_id: 6,
    topic_label: 'International',
    headline: 'Le Maroc et l\'Espagne renforcent leur cooperation bilaterale',
    article_count: 4,
    sources: ['MAP', 'Hespress', 'Le360', 'Aujourd\'hui'],
    ai_summary: 'A l\'issue de la 14e reunion de haut niveau maroco-espagnole, les deux pays ont signe 22 accords de cooperation couvrant le transport, l\'energie, la securite et la migration. Le sommet a ete marque par l\'annonce d\'un projet de liaison ferroviaire a grande vitesse entre Tanger et Algericas. Les echanges commerciaux bilateraux ont atteint 18 milliards d\'euros en 2024.',
    model_used: 'gpt-4o',
    article_count_at_summary: 4,
    image_url: '/images/cluster-6.jpg',
    published_at: new Date(Date.now() - 12 * 3600000).toISOString(),
  },
  {
    cluster_id: 7,
    topic_label: 'Sante',
    headline: 'Campagne nationale de vaccination contre la grippe saisonniere',
    article_count: 3,
    sources: ['Le360', 'Hespress', '2M'],
    ai_summary: 'Le ministere de la Sante a lance sa campagne annuelle de vaccination contre la grippe saisonniere, ciblant prioritairement les personnes agees, les femmes enceintes et les professionnels de sante. Plus de 2,5 millions de doses sont disponibles gratuitement dans les centres de sante du royaume. La campagne vise a reduire la pression sur les services d\'urgence pendant l\'hiver.',
    model_used: 'gpt-4o',
    article_count_at_summary: 3,
    image_url: '/images/cluster-7.jpg',
    published_at: new Date(Date.now() - 14 * 3600000).toISOString(),
  },
  {
    cluster_id: 8,
    topic_label: 'Environnement',
    headline: 'Le Maroc atteint son objectif d\'energies renouvelables a 5 ans d\'avance',
    article_count: 4,
    sources: ['L\'Economiste', 'Hespress', 'TelQuel', 'Aujourd\'hui'],
    ai_summary: 'Selon le dernier rapport de l\'Agence internationale des energies renouvelables, le Maroc a atteint 42% de part d\'energies renouvelables dans son mix energetique, depassant son objectif initial fixe a 2030. La capacite installee totale atteint 5 200 MW, repartis entre solaire, eolien et hydroelectrique. Le complexe solaire de Noor Ouarzazate reste le plus grand projet d\'Afrique.',
    model_used: 'gpt-4o',
    article_count_at_summary: 4,
    image_url: '/images/cluster-8.jpg',
    published_at: new Date(Date.now() - 16 * 3600000).toISOString(),
  },
  {
    cluster_id: 9,
    topic_label: 'Societe',
    headline: 'Hausse des salaires minimaux dans le secteur prive au Maroc',
    article_count: 5,
    sources: ['L\'Economiste', 'Hespress', 'Le360', 'TelQuel', 'Aujourd\'hui'],
    ai_summary: 'Le gouvernement marocain a annonce une revalorisation du SMIG (Salaire Minimum Interprofessionnel Garanti) de 10% a compter du 1er juillet 2025. Cette augmentation beneficiera a pres de 1,2 million de travailleurs du secteur prive. La mesure s\'accompagne de nouvelles dispositions pour la protection sociale et la couverture medicale des travailleurs independants.',
    model_used: 'gpt-4o',
    article_count_at_summary: 5,
    image_url: '/images/cluster-9.jpg',
    published_at: new Date(Date.now() - 18 * 3600000).toISOString(),
  },
  {
    cluster_id: 10,
    topic_label: 'Economie',
    headline: 'Ryanair ouvre 8 nouvelles lignes au depart de Marrakech',
    article_count: 3,
    sources: ['L\'Economiste', 'Le360', 'Hespress'],
    ai_summary: 'La compagnie aeree low-cost Ryanair a annonce l\'ouverture de 8 nouvelles lignes au depart de l\'aeroport Marrakech-Menara pour la saison estivale 2025. Les destinations incluent Prague, Budapest, Stockholm, Naples, et Copenhague. Cette extension porte a 58 le nombre de destinations europeennes desservies depuis Marrakech, renforcant la position du Maroc comme hub touristique majeur.',
    model_used: 'gpt-4o',
    article_count_at_summary: 3,
    image_url: '/images/cluster-10.jpg',
    published_at: new Date(Date.now() - 20 * 3600000).toISOString(),
  },
  {
    cluster_id: 11,
    topic_label: 'Politique',
    headline: 'Elections communales : les preparations battent leur plein',
    article_count: 6,
    sources: ['Hespress', 'Le360', '2M', 'TelQuel', 'L\'Economiste', 'MAP'],
    ai_summary: 'Le ministere de l\'Interieur a annonce que les preparations pour les elections communales et regionales prevues en septembre 2025 sont bien avancees. Plus de 15 millions d\'electeurs sont appeles aux urnes. De nouvelles dispositions concernant le financement des campagnes et la representation des jeunes ont ete adoptees par la commission electorale nationale.',
    model_used: 'gpt-4o',
    article_count_at_summary: 6,
    image_url: '/images/cluster-11.jpg',
    published_at: new Date(Date.now() - 22 * 3600000).toISOString(),
  },
  {
    cluster_id: 12,
    topic_label: 'Sport',
    headline: 'Achraf Hakimi brillant avec le PSG en Ligue des Champions',
    article_count: 4,
    sources: ['Arryadia', 'Hespress', 'Le360', 'BeIN Sports'],
    ai_summary: 'Le lateral droit international marocain Achraf Hakimi a livre une performance exceptionnelle lors du quart de finale aller de la Ligue des Champions. Auteur d\'un but et d\'une passe decisive, l\'ancien joueur du Real Madrid a ete designe homme du match. Son entraîneur a declare que Hakimi etait "au sommet de son art" et un exemple pour les jeunes joueurs marocains.',
    model_used: 'gpt-4o',
    article_count_at_summary: 4,
    image_url: '/images/cluster-12.jpg',
    published_at: new Date(Date.now() - 24 * 3600000).toISOString(),
  },
  {
    cluster_id: 13,
    topic_label: 'Culture',
    headline: 'Un film marocain selectionne au Festival de Cannes 2025',
    article_count: 3,
    sources: ['TelQuel', 'Hespress', 'Le360'],
    ai_summary: 'Le long-metrage "Les Etoiles de Taroudant" de la realisatrice marocaine Sofia Alaoui a ete selectionne en competition officielle au Festival de Cannes 2025. Ce drame familial explore les tensions entre tradition et modernite dans un village de l\'Atlas. Il s\'agit du premier film marocain en competition depuis 2015, marquant le retour du cinema marocain sur la scene internationale.',
    model_used: 'gpt-4o',
    article_count_at_summary: 3,
    image_url: '/images/cluster-13.jpg',
    published_at: new Date(Date.now() - 26 * 3600000).toISOString(),
  },
  {
    cluster_id: 14,
    topic_label: 'Technologie',
    headline: 'Inwi et Huawei lancent la 5G au Maroc dans trois villes',
    article_count: 5,
    sources: ['Hespress', 'L\'Economiste', 'TelQuel', 'Le360', 'Aujourd\'hui'],
    ai_summary: 'Inwi, en partenariat avec Huawei, a annonce le lancement commercial de la 5G au Maroc. Le deploiement initial couvre Casablanca, Rabat et Marrakech, avec une couverture prevue de 15 villes d\'ici fin 2025. Les debits atteignent 1,2 Gbps en tests, soit 20 fois plus rapide que la 4G. L\'ANRT a alloue les frequences 3,5 GHz apres une enquete publique.',
    model_used: 'gpt-4o',
    article_count_at_summary: 5,
    image_url: '/images/cluster-14.jpg',
    published_at: new Date(Date.now() - 28 * 3600000).toISOString(),
  },
  {
    cluster_id: 15,
    topic_label: 'Sante',
    headline: 'Nouvel hopital universitaire international a Tanger Med',
    article_count: 3,
    sources: ['Le360', 'Hespress', 'L\'Economiste'],
    ai_summary: 'La pose de la premiere pierre du nouvel hopital universitaire international de Tanger Med a eu lieu ce matin. D\'un cout de 3,2 milliards de dirhams, cet etablissement de 650 lits disposera des dernieres technologies en cardiologie, oncologie et chirurgie robotique. La construction devrait s\'achever en 2027, avec un objectif de certification Joint Commission International.',
    model_used: 'gpt-4o',
    article_count_at_summary: 3,
    image_url: '/images/cluster-15.jpg',
    published_at: new Date(Date.now() - 30 * 3600000).toISOString(),
  },
  {
    cluster_id: 16,
    topic_label: 'International',
    headline: 'Le Maroc reaffirme son soutien a la cause palestinienne a l\'ONU',
    article_count: 4,
    sources: ['MAP', 'Hespress', 'Le360', 'Aujourd\'hui'],
    ai_summary: 'L\'ambassadeur representant permanent du Maroc aupres des Nations Unies a reaffirme l\'attachement du Royaume a la cause palestinienne lors d\'une seance du Conseil de securite. Le Maroc a appele a une solution a deux Etats et a denonce la poursuite de la colonisation israelienne. Le discours a ete salue par plusieurs delegations arabes et europeennes.',
    model_used: 'gpt-4o',
    article_count_at_summary: 4,
    image_url: '/images/cluster-16.jpg',
    published_at: new Date(Date.now() - 32 * 3600000).toISOString(),
  },
  {
    cluster_id: 17,
    topic_label: 'Environnement',
    headline: 'Secheresse : les reserves d\'eau des barrages marocains en baisse',
    article_count: 5,
    sources: ['Hespress', 'L\'Economiste', 'Le360', 'TelQuel', 'Aujourd\'hui'],
    ai_summary: 'Les reserves d\'eau des barrages marocains ont atteint 32% de leur capacite totale, en baisse de 15 points par rapport a la moyenne des cinq dernieres annees. Le ministere de l\'Equipement a lance un plan d\'urgence incluant des restrictions d\'irrigation dans certaines regions. Des projets de dessalement de l\'eau de mer sont acceleres, notamment a Agadir et Laayoune.',
    model_used: 'gpt-4o',
    article_count_at_summary: 5,
    image_url: '/images/cluster-17.jpg',
    published_at: new Date(Date.now() - 34 * 3600000).toISOString(),
  },
  {
    cluster_id: 18,
    topic_label: 'Societe',
    headline: 'Hausse significative du nombre de touristes etrangers au premier trimestre',
    article_count: 4,
    sources: ['L\'Economiste', 'Hespress', 'Le360', 'TelQuel'],
    ai_summary: 'L\'Observatoire du tourisme marocain a annonce une hausse de 23% des arrivees de touristes etrangers au premier trimestre 2025 par rapport a 2024. Le Maroc a accueilli 4,2 millions de visiteurs, avec une forte croissance des marches francais, espagnol et britannique. Les recettes touristiques ont atteint 28 milliards de dirhams, un record pour cette periode.',
    model_used: 'gpt-4o',
    article_count_at_summary: 4,
    image_url: '/images/cluster-18.jpg',
    published_at: new Date(Date.now() - 36 * 3600000).toISOString(),
  },
]

const CLUSTER_DETAILS: Record<number, ClusterDetail> = {}

// Build detailed cluster data with articles
MOCK_CLUSTERS.forEach((cluster) => {
  const articles = Array.from({ length: cluster.article_count }, (_, i) => ({
    article_id: cluster.cluster_id * 100 + i,
    title: generateArticleTitle(cluster.headline, i),
    source: cluster.sources[i % cluster.sources.length],
    url: 'https://example.com/article/' + (cluster.cluster_id * 100 + i),
    published_date: new Date(Date.now() - (i + 1) * 3600000).toISOString(),
    scraped_at: new Date(Date.now() - i * 1800000).toISOString(),
    body_preview: generateBodyPreview(cluster.topic_label, i),
  }))

  CLUSTER_DETAILS[cluster.cluster_id] = {
    ...cluster,
    summary_updated_at: new Date(Date.now() - 3600000).toISOString(),
    articles,
  }
})

function generateArticleTitle(headline: string, index: number): string {
  const variants = [
    `${headline} : ce qu'il faut retenir`,
    `${headline} - Les details de l'annonce`,
    `Analyse : ${headline.toLowerCase()}`,
    `${headline} : les reactions`,
    `En direct - ${headline}`,
    `Point de vue : ${headline.toLowerCase()}`,
  ]
  return variants[index % variants.length]
}

function generateBodyPreview(topic: string, index: number): string {
  const previews: Record<string, string[]> = {
    Politique: [
      'Les experts politiques analysent les implications de cette decision sur le paysage politique national.',
      'Les partis d\'opposition ont reagi avec prudence a cette annonce du gouvernement.',
      'Les details du projet seront discutes lors de la prochaine session parlementaire.',
    ],
    Economie: [
      'Les marches financiers ont reagi positivement a cette annonce des le debut de la seance.',
      'Les analystes estiment que cette mesure impactera directement le pouvoir d\'achat des menages.',
      'Le secteur prive salue cette initiative qui devrait stimuler la croissance.',
    ],
    Sport: [
      'L\'entraineur a felicite ses joueurs pour leur performance exceptionnelle.',
      'Les supporters ont celebre cette victoire dans les rues de la ville.',
      'Cette performance renforce les chances de qualification pour la prochaine phase.',
    ],
    Culture: [
      'Les organisateurs attendent une affluence record pour cette edition.',
      'Les artistes participants expriment leur joie de participer a cet evenement.',
      'Cette manifestation culturelle met en valeur le riche patrimoine du Maroc.',
    ],
    default: [
      'Les experts commentent cette information et ses implications pour le pays.',
      'Les autorites ont confirme les details de cette annonce.',
      'La population suit avec interet l\'evolution de cette situation.',
    ],
  }
  const topicPreviews = previews[topic] || previews.default
  return topicPreviews[index % topicPreviews.length]
}

// ===================== SIDEBAR MOCK DATA =====================

const MOCK_DAILY_BRIEFING: DailyBriefingData = {
  catchUp: [
    {
      id: 1,
      summary: 'Le gouvernement adopte un projet de loi de finances rectificative prevoyant une baisse de l\'IS et de nouvelles tranches IR.',
      topic: 'Politique',
      clusterId: 1,
    },
    {
      id: 2,
      summary: 'Les IED au Maroc ont atteint 32,5 milliards de DH en 2024, en hausse de 28%, portes par l\'auto et les ENR.',
      topic: 'Economie',
      clusterId: 3,
    },
    {
      id: 3,
      summary: 'Le Wydad s\'impose 2-1 face au Raja au Stade Mohammed V et consolide sa place de leader du Botola.',
      topic: 'Sport',
      clusterId: 2,
    },
  ],
  trending: [
    { label: 'Reforme fiscale', count: 47 },
    { label: 'Botola Pro', count: 38 },
    { label: 'Investissements', count: 34 },
    { label: 'Data Center', count: 29 },
    { label: 'Gnaoua', count: 25 },
    { label: '5G Maroc', count: 22 },
    { label: 'Tourisme', count: 19 },
    { label: 'Secheresse', count: 17 },
    { label: 'Cannes 2025', count: 15 },
    { label: 'Diaspora', count: 12 },
  ],
  anchor: {
    date: new Date().toISOString(),
    formattedDate: new Date().toLocaleDateString('fr-FR', { day: 'numeric', month: 'long', year: 'numeric' }),
    dayName: new Date().toLocaleDateString('fr-FR', { weekday: 'long' }),
    usdToMad: 10.14,
    eurToMad: 10.85,
    weather: {
      condition: 'sunny',
      temp: 24,
      feelsLike: 26,
      humidity: 65,
      windSpeed: 18,
    },
  },
}

const MOCK_PUBLISHERS: PublisherNews[] = [
  {
    publisherId: 'hespress',
    name: 'Hespress',
    initials: 'HE',
    color: '#C8543D',
    topHeadline: 'Reforme fiscale 2025 : ce qui change pour les Marocains des le 1er juillet',
    topUrl: 'https://www.hespress.com',
    articleCount: 156,
    updatedAt: new Date(Date.now() - 15 * 60000).toISOString(),
  },
  {
    publisherId: 'map',
    name: 'MAP',
    initials: 'MA',
    color: '#1E3A5F',
    topHeadline: 'Le Maroc et l\'Espagne signent 22 accords de cooperation bilaterale',
    topUrl: 'https://www.mapnews.ma',
    articleCount: 89,
    updatedAt: new Date(Date.now() - 32 * 60000).toISOString(),
  },
  {
    publisherId: 'le360',
    name: 'Le360',
    initials: 'L3',
    color: '#7A8B5C',
    topHeadline: 'Wydad-Raja : le derby de tous les records en images',
    topUrl: 'https://fr.le360.ma',
    articleCount: 134,
    updatedAt: new Date(Date.now() - 8 * 60000).toISOString(),
  },
  {
    publisherId: 'leconomiste',
    name: 'L\'Economiste',
    initials: 'LE',
    color: '#C9A84C',
    topHeadline: 'IED : 32,5 milliards de dirhams, le Maroc bat son record historique',
    topUrl: 'https://www.leconomiste.com',
    articleCount: 72,
    updatedAt: new Date(Date.now() - 45 * 60000).toISOString(),
  },
  {
    publisherId: 'telquel',
    name: 'TelQuel',
    initials: 'TQ',
    color: '#9B6B9E',
    topHeadline: 'Cannes 2025 : "Les Etoiles de Taroudant" en competition officielle',
    topUrl: 'https://telquel.ma',
    articleCount: 98,
    updatedAt: new Date(Date.now() - 22 * 60000).toISOString(),
  },
  {
    publisherId: '2m',
    name: '2M',
    initials: '2M',
    color: '#5B8DB8',
    topHeadline: 'Campagne de vaccination : 2,5 millions de doses disponibles gratuitement',
    topUrl: 'https://2m.ma',
    articleCount: 67,
    updatedAt: new Date(Date.now() - 55 * 60000).toISOString(),
  },
]

const MOCK_LANGUAGE_SPLIT: LanguageSplit = {
  arabic: 52,
  french: 35,
  english: 13,
  totalArticles: 487,
}

// ===================== SIDEBAR MOCK API FUNCTIONS =====================

export async function mockFetchDailyBriefing(): Promise<DailyBriefingData> {
  await delay(400)
  return { ...MOCK_DAILY_BRIEFING }
}

export async function mockFetchPublishers(): Promise<PublisherNews[]> {
  await delay(500)
  return [...MOCK_PUBLISHERS]
}

export async function mockFetchLanguageSplit(): Promise<LanguageSplit> {
  await delay(300)
  return { ...MOCK_LANGUAGE_SPLIT }
}

// Mock API functions
export async function mockFetchClusters(
  page: number = 1,
  pageSize: number = 20,
  topic?: string
): Promise<ClusterResponse> {
  // Simulate network delay
  await delay(800)

  let items = [...MOCK_CLUSTERS]

  if (topic && topic !== 'Tous') {
    items = items.filter((c) => c.topic_label === topic)
  }

  const start = (page - 1) * pageSize
  const end = start + pageSize
  const paginated = items.slice(start, end)

  return {
    items: paginated,
    total: items.length,
    page,
    page_size: pageSize,
    has_next: end < items.length,
  }
}

export async function mockFetchClusterDetail(clusterId: number): Promise<ClusterDetail> {
  await delay(500)

  const detail = CLUSTER_DETAILS[clusterId]
  if (!detail) {
    throw new Error('Cluster introuvable')
  }

  return detail
}

export async function mockFetchStats(): Promise<StatsData> {
  await delay(700)

  return {
    total_articles: 12547,
    active_sources: 186,
    topics_covered: 342,
    ai_summaries_generated: 8934,
    articles_per_day: [
      { date: '2025-04-13', count: 45 },
      { date: '2025-04-14', count: 52 },
      { date: '2025-04-15', count: 38 },
      { date: '2025-04-16', count: 61 },
      { date: '2025-04-17', count: 55 },
      { date: '2025-04-18', count: 42 },
      { date: '2025-04-19', count: 48 },
    ],
    top_topics: [
      { topic: 'Politique', count: 892 },
      { topic: 'Economie', count: 734 },
      { topic: 'Sport', count: 612 },
      { topic: 'Culture', count: 498 },
      { topic: 'Technologie', count: 445 },
      { topic: 'Societe', count: 389 },
      { topic: 'International', count: 356 },
      { topic: 'Sante', count: 298 },
    ],
  }
}

export async function mockLogin(email: string, _password: string): Promise<AuthResponse> {
  await delay(800)

  // Accept any credentials for demo
  return {
    token: 'mock_jwt_token_' + Date.now(),
    user: {
      id: 1,
      name: email.split('@')[0] || 'Utilisateur',
      email,
    },
  }
}

export async function mockRegister(
  _name: string,
  email: string,
  _password: string
): Promise<AuthResponse> {
  await delay(800)
  return mockLogin(email, _password)
}

export async function mockTrackInteraction(): Promise<void> {
  // Silent success - no console log
  await delay(50)
}

function delay(ms: number): Promise<void> {
  return new Promise((resolve) => setTimeout(resolve, ms))
}
