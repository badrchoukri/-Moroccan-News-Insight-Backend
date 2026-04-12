export const topicColors = {
  'Politique': { bg: 'bg-blue-500/20', text: 'text-blue-400', border: 'border-blue-500/30' },
  'Économie': { bg: 'bg-emerald-500/20', text: 'text-emerald-400', border: 'border-emerald-500/30' },
  'Société': { bg: 'bg-purple-500/20', text: 'text-purple-400', border: 'border-purple-500/30' },
  'Sport': { bg: 'bg-orange-500/20', text: 'text-orange-400', border: 'border-orange-500/30' },
  'Culture': { bg: 'bg-pink-500/20', text: 'text-pink-400', border: 'border-pink-500/30' },
  'Technologie': { bg: 'bg-cyan-500/20', text: 'text-cyan-400', border: 'border-cyan-500/30' },
  'International': { bg: 'bg-indigo-500/20', text: 'text-indigo-400', border: 'border-indigo-500/30' },
  'Santé': { bg: 'bg-rose-500/20', text: 'text-rose-400', border: 'border-rose-500/30' },
  'Environnement': { bg: 'bg-green-500/20', text: 'text-green-400', border: 'border-green-500/30' },
  'default': { bg: 'bg-gray-500/20', text: 'text-gray-400', border: 'border-gray-500/30' },
};

export const getTopicColor = (topic) => {
  return topicColors[topic] || topicColors.default;
};

export const mockClusters = [
  {
    cluster_id: 394,
    topic_label: "Politique",
    article_count: 5,
    sources: ["Hespress", "Le360", "Akhbar Al Yaoum", "Medias24", "Al Aoual"],
    ai_summary: "Le gouvernement marocain a annoncé une nouvelle réforme fiscale visant à stimuler l'investissement étranger et à alléger la charge fiscale des PME. Cette réforme comprend des réductions d'impôts pour les entreprises innovantes et des mesures de simplification administrative. Les réactions politiques sont partagées, avec des applaudissements de la part du patronat et des réserves exprimées par certains syndicats.",
    model_used: "groq",
    articles: [
      {
        title: "Réforme fiscale 2026 : Ce qui change pour les entreprises",
        source: "Hespress",
        url: "https://hespress.com/economie/394-reforme-fiscale",
        published_date: "2026-04-11",
        body_preview: "Le Conseil de gouvernement a adopté ce jeudi le projet de loi de finances rectificative..."
      },
      {
        title: "Nouvelle politique fiscale : Les PME sont les grandes gagnantes",
        source: "Le360",
        url: "https://le360.ma/economie/reforme-fiscale-pme",
        published_date: "2026-04-11",
        body_preview: "Le taux d'imposition des petites et moyennes entreprises passera de 20% à 15%..."
      },
      {
        title: "Syndicats : La réforme fiscale avantage les grandes entreprises",
        source: "Akhbar Al Yaoum",
        url: "https://akhbaralyoum.ma/politique/syndicats-reforme",
        published_date: "2026-04-10",
        body_preview: "Les organisations syndicales dénoncent une réforme qui ne profite qu'aux multinationales..."
      },
      {
        title: "Analyse : Impact économique de la réforme fiscale marocaine",
        source: "Medias24",
        url: "https://medias24.com/analyse-reforme-fiscale",
        published_date: "2026-04-11",
        body_preview: "Les experts prévoient une augmentation de 3% des investissements étrangers..."
      },
      {
        title: "Fiscalité : Les députés examinent le projet de loi",
        source: "Al Aoual",
        url: "https://alaoual.ma/parlement/reforme-fiscale",
        published_date: "2026-04-09",
        body_preview: "La commission des finances à la Chambre des représentants commence l'examen..."
      }
    ]
  },
  {
    cluster_id: 395,
    topic_label: "Économie",
    article_count: 8,
    sources: ["La Vie Eco", "Les Inspirations ECO", "Boursenews", "Medias24", "Le360"],
    ai_summary: "La Bourse de Casablanca a atteint un niveau historique avec l'indice MASI dépassant les 150 000 points. Cette performance est portée par le secteur technologique et les récentes introductions en bourse. Les analystes attribuent cette hausse aux réformes réglementaires et à l'attrait croissant des investisseurs étrangers pour le marché marocain.",
    model_used: "groq",
    articles: [
      {
        title: "Record historique : La Bourse de Casablanca franchit les 150 000 points",
        source: "La Vie Eco",
        url: "https://lavieeco.com/bourse/record-historique",
        published_date: "2026-04-12",
        body_preview: "L'indice MASI a clôturé à 150 234 points, soit une hausse de 2.8%..."
      },
      {
        title: "Tech : Les startups marocaines brillent en bourse",
        source: "Les Inspirations ECO",
        url: "https://lesinspirations.co/tech/startups-bourse",
        published_date: "2026-04-12",
        body_preview: "Les entreprises technologiques représentent désormais 25% de la capitalisation..."
      },
      {
        title: "Investisseurs étrangers : Pourquoi ils choisissent le Maroc",
        source: "Boursenews",
        url: "https://boursenews.ma/investisseurs-etrangers",
        published_date: "2026-04-11",
        body_preview: "Les flux d'investissements étrangers ont atteint 500 millions de dirhams ce trimestre..."
      },
      {
        title: "Analyse : La réforme de la Bourse porte ses fruits",
        source: "Medias24",
        url: "https://medias24.com/analyse-bourse-reforme",
        published_date: "2026-04-11",
        body_preview: "Les nouvelles mesures de régulation ont restauré la confiance des investisseurs..."
      },
      {
        title: "Maroc Telecom et Inwi tirent le marché vers le haut",
        source: "Le360",
        url: "https://le360.ma/economie/telecoms-bourse",
        published_date: "2026-04-12",
        body_preview: "Les deux opérateurs télécoms ont enregistré une progression de 4.5%..."
      },
      {
        title: "IPO : Deux nouvelles entreprises entrent en bourse",
        source: "La Vie Eco",
        url: "https://lavieeco.com/ipo/nouvelles-entreprises",
        published_date: "2026-04-10",
        body_preview: "Les introductions en bourse de TechMaroc et GreenEnergy ont été sursouscrites..."
      },
      {
        title: "Les banques marocaines profitent de la hausse",
        source: "Boursenews",
        url: "https://boursenews.ma/banques/hausse-bourse",
        published_date: "2026-04-11",
        body_preview: "Le secteur bancaire affiche une performance de 3.2% cette semaine..."
      },
      {
        title: "Perspectives : Les analystes restent optimistes",
        source: "Les Inspirations ECO",
        url: "https://lesinspirations.co/perspectives/bourse-2026",
        published_date: "2026-04-12",
        body_preview: "Les prévisions pour le second semestre restent positives malgré les incertitudes..."
      }
    ]
  },
  {
    cluster_id: 396,
    topic_label: "Sport",
    article_count: 12,
    sources: ["Le360 Sport", "Hespress Sport", "Arryadia", "Koora", "Maroc Football"],
    ai_summary: "L'équipe nationale marocaine des moins de 23 ans s'est qualifiée pour les Jeux Olympiques de Paris 2024 après sa victoire contre l'Égypte en finale de la CAN U23. Cette qualification historique marque la première participation du Maroc au tournoi olympique de football depuis 2012. Les Lions de l'Atlas U23 ont dominé la compétition avec un jeu offensif et une défense solide.",
    model_used: "groq",
    articles: [
      {
        title: "CAN U23 : Le Maroc champion et qualifié pour Paris 2024 !",
        source: "Le360 Sport",
        url: "https://le360.ma/sport/can-u23-maroc-champion",
        published_date: "2026-04-12",
        body_preview: "Les Lions de l'Atlas U23 ont battu l'Égypte 2-1 en finale et décrochent leur ticket..."
      },
      {
        title: "Historique ! Le Maroc retourne aux JO après 12 ans d'absence",
        source: "Hespress Sport",
        url: "https://hespress.com/sport/jo-paris-2024",
        published_date: "2026-04-12",
        body_preview: "Cette qualification représente un tournant pour le football marocain..."
      },
      {
        title: "Analyse : Les clés du succès des U23 marocains",
        source: "Arryadia",
        url: "https://arryadia.snrt.ma/analyse-u23",
        published_date: "2026-04-12",
        body_preview: "Le sélectionneur a su construire une équipe équilibrée et compétitive..."
      },
      {
        title: "Les héros de la qualification olympique",
        source: "Koora",
        url: "https://koora.ma/heros-qualification",
        published_date: "2026-04-12",
        body_preview: "Découvrez les joueurs qui ont marqué cette campagne historique..."
      },
      {
        title: "JO Paris 2024 : Le tirage au sort approche",
        source: "Maroc Football",
        url: "https://marocfootball.com/jo-tirage",
        published_date: "2026-04-11",
        body_preview: "Le Maroc sera dans le chapeau 3 lors du tirage au sort du tournoi olympique..."
      }
    ]
  },
  {
    cluster_id: 397,
    topic_label: "Technologie",
    article_count: 4,
    sources: ["Medias24", "Le360", "Hespress"],
    ai_summary: "Le Maroc accueille le premier centre de données hyperscale d'Afrique du Nord, un investissement de 300 millions de dollars d'un géant américain du cloud. Ce projet créera 500 emplois directs et positionnera le Royaume comme hub technologique régional. Le centre utilisera 100% d'énergie renouvelable et intégrera des technologies de refroidissement innovantes.",
    model_used: "groq",
    articles: [
      {
        title: "300 millions $ : Un géant du cloud s'installe au Maroc",
        source: "Medias24",
        url: "https://medias24.com/tech/datacenter-maroc",
        published_date: "2026-04-11",
        body_preview: "Le centre de données couvrira 50 000 m² et sera opérationnel dès 2027..."
      },
      {
        title: "Le Maroc, nouveau hub technologique de l'Afrique",
        source: "Le360",
        url: "https://le360.ma/tech/hub-technologique",
        published_date: "2026-04-11",
        body_preview: "Ce projet attire l'attention des grandes entreprises technologiques mondiales..."
      },
      {
        title: "500 emplois créés par le nouveau datacenter",
        source: "Hespress",
        url: "https://hespress.com/economie/emplois-datacenter",
        published_date: "2026-04-10",
        body_preview: "Les recrutements commenceront dès le mois prochain pour les profils techniques..."
      },
      {
        title: "Green IT : Un datacenter 100% renouvelable",
        source: "Medias24",
        url: "https://medias24.com/environnement/green-datacenter",
        published_date: "2026-04-10",
        body_preview: "Le projet intègre des panneaux solaires et des systèmes de refroidissement innovants..."
      }
    ]
  },
  {
    cluster_id: 398,
    topic_label: "Société",
    article_count: 7,
    sources: ["2M", "Hespress", "Chouf TV", "Akhbar Al Yaoum", "Le360"],
    ai_summary: "Une vaste campagne de vaccination contre la grippe saisonnière est lancée à travers le Royaume, ciblant prioritairement les personnes âgées et les professionnels de santé. Le ministère de la Santé a commandé 2 millions de doses et déployé des unités mobiles dans les zones rurales. Cette initiative vise à prévenir une épidémie après une augmentation des cas ces dernières semaines.",
    model_used: "groq",
    articles: [
      {
        title: "Campagne de vaccination : 2 millions de doses disponibles",
        source: "2M",
        url: "https://2m.ma/sante/vaccination-grippe",
        published_date: "2026-04-12",
        body_preview: "Le ministère de la Santé annonce le lancement de la campagne nationale..."
      },
      {
        title: "Grippe saisonnière : Les zones les plus touchées",
        source: "Hespress",
        url: "https://hespress.com/sante/grippe-zones",
        published_date: "2026-04-11",
        body_preview: "Les régions de Casablanca et Rabat enregistrent le plus grand nombre de cas..."
      },
      {
        title: "Unités mobiles : La vaccination arrive dans les villages",
        source: "Chouf TV",
        url: "https://chouftv.ma/sante/unites-mobiles",
        published_date: "2026-04-11",
        body_preview: "Des équipes médicales parcourront les zones rurales pour vacciner la population..."
      },
      {
        title: "Médecins : Pourquoi il faut se vacciner",
        source: "Akhbar Al Yaoum",
        url: "https://akhbaralyoum.ma/sante/vaccination-importance",
        published_date: "2026-04-10",
        body_preview: "Les professionnels de santé insistent sur l'importance de la vaccination préventive..."
      },
      {
        title: "Les personnes à risque prioritaires",
        source: "Le360",
        url: "https://le360.ma/sante/personnes-risque",
        published_date: "2026-04-10",
        body_preview: "Personnes âgées, femmes enceintes et diabétiques sont les premières concernées..."
      }
    ]
  },
  {
    cluster_id: 399,
    topic_label: "International",
    article_count: 6,
    sources: ["Jeune Afrique", "Le360", "Medias24", "Hespress"],
    ai_summary: "Les relations diplomatiques entre le Maroc et l'Espagne connaissent un nouveau souffle avec la signature de plusieurs accords bilatéraux dans les domaines de l'énergie, de la pêche et de la sécurité. Cette détente intervient après des mois de tensions et ouvre la voie à une coopération renforcée. Les échanges commerciaux devraient augmenter de 15% d'ici la fin de l'année.",
    model_used: "groq",
    articles: [
      {
        title: "Maroc-Espagne : Nouvelle ère de coopération",
        source: "Jeune Afrique",
        url: "https://jeuneafrique.com/maroc-espagne-cooperation",
        published_date: "2026-04-12",
        body_preview: "Plusieurs accords stratégiques ont été signés lors du sommet bilatéral..."
      },
      {
        title: "Accord de pêche : Ce qui change pour les deux pays",
        source: "Le360",
        url: "https://le360.ma/international/accord-peche",
        published_date: "2026-04-11",
        body_preview: "Le nouvel accord prévoit une extension des zones de pêche pour les deux flottes..."
      },
      {
        title: "Énergie : Le Maroc et l'Espagne renforcent leurs liens",
        source: "Medias24",
        url: "https://medias24.com/energie/maroc-espagne",
        published_date: "2026-04-11",
        body_preview: "Un projet d'interconnexion électrique supplémentaire est en cours d'étude..."
      },
      {
        title: "Sécurité : Coopération renforcée contre le terrorisme",
        source: "Hespress",
        url: "https://hespress.com/international/securite-cooperation",
        published_date: "2026-04-10",
        body_preview: "Les services de renseignement des deux pays partagent désormais plus d'informations..."
      }
    ]
  }
];

export const statsData = {
  totalClusters: 156,
  articlesAnalyzed: 2847,
  sources: 42,
  activeNow: 12
};
