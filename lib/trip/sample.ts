import type { TripRequest } from './request';
import type { ItineraryDraft } from './schema';
import { finalizeTrip, type Trip } from './trip';

// A hand-written example so the app can be explored without an OpenAI key.
// Prices are rough estimates for two people.
const request: TripRequest = {
  destination: 'Lisbon, Portugal',
  startDate: null,
  days: 3,
  budget: 1200,
  currency: 'EUR',
  travelers: 2,
  interests: ['food', 'history', 'architecture'],
  pace: 'balanced',
  notes: '',
};

type DraftActivity = ItineraryDraft['days'][number]['activities'][number];

function stop(
  time: string,
  name: string,
  category: DraftActivity['category'],
  estimatedCost: number,
  durationMinutes: number,
  address: string,
  lat: number,
  lng: number,
  description: string,
  tip: string | null = null,
): DraftActivity {
  return { time, name, category, estimatedCost, durationMinutes, description, tip, location: { name, address, lat, lng } };
}

const draft: ItineraryDraft = {
  tripTitle: 'Three Days of Tiles, Trams and Pastéis in Lisbon',
  summary:
    'A walkable long weekend through Lisbon’s hills: castle views and fado in Alfama, the monuments of Belém, and a final day of trams, viewpoints and markets. Most sights are clustered, so you’ll spend more time exploring than commuting.',
  destination: { name: 'Lisbon', country: 'Portugal', lat: 38.7223, lng: -9.1393 },
  lodging: { suggestion: 'Boutique guesthouse or mid-range hotel', area: 'Baixa / Chiado', nightlyCost: 130 },
  dailyTransportCost: 13,
  days: [
    {
      title: 'Castle hills and fado in Alfama',
      neighborhood: 'Alfama & Baixa',
      activities: [
        stop('09:30', 'Castelo de São Jorge', 'sightseeing', 30, 90, 'R. de Santa Cruz do Castelo', 38.7139, -9.1335,
          'Moorish castle on Lisbon’s highest hill with sweeping views over the river and red rooftops.', 'Arrive at opening to beat the tour groups.'),
        stop('11:30', 'Miradouro de Santa Luzia', 'sightseeing', 0, 30, 'Largo Santa Luzia', 38.7117, -9.1302,
          'Tiled terrace with bougainvillea and one of the classic views over Alfama.'),
        stop('12:15', 'Sé de Lisboa', 'culture', 10, 45, 'Largo da Sé', 38.7099, -9.1334,
          'Lisbon’s 12th-century cathedral, a fortress-like church that survived the 1755 earthquake.'),
        stop('13:30', 'Time Out Market Lisboa', 'food', 35, 75, 'Av. 24 de Julho 49', 38.7069, -9.1459,
          'Food hall with stalls from well-known local chefs. Easy to try several dishes.'),
        stop('15:30', 'Praça do Comércio & Arco da Rua Augusta', 'sightseeing', 10, 75, 'Praça do Comércio', 38.7075, -9.1364,
          'Grand riverside square. Climb the triumphal arch for a view down Rua Augusta.'),
        stop('20:00', 'Dinner and fado at Clube de Fado', 'food', 90, 150, 'R. de São João da Praça 86', 38.7105, -9.1305,
          'Traditional Portuguese dinner with live fado, Lisbon’s soulful folk music.', 'Book a table a few days ahead.'),
      ],
    },
    {
      title: 'Belém: monuments and pastries',
      neighborhood: 'Belém',
      activities: [
        stop('09:30', 'Mosteiro dos Jerónimos', 'culture', 36, 90, 'Praça do Império', 38.6979, -9.2068,
          'UNESCO-listed monastery with an ornate Manueline cloister.', 'Buy tickets online to skip the long queue.'),
        stop('11:15', 'Pastéis de Belém', 'food', 8, 30, 'R. de Belém 84-92', 38.6975, -9.2032,
          'The original custard tart bakery, open since 1837. Eat them warm with cinnamon.'),
        stop('12:00', 'Torre de Belém', 'sightseeing', 24, 60, 'Av. Brasília', 38.6916, -9.216,
          '16th-century riverside fortress that once guarded the entrance to Lisbon’s harbor.'),
        stop('13:15', 'MAAT – Museum of Art, Architecture and Technology', 'culture', 22, 75, 'Av. Brasília', 38.6956, -9.1947,
          'A wave-shaped modern museum. Walk over its roof for river views.'),
        stop('15:00', 'Late lunch at LX Factory', 'food', 30, 90, 'R. Rodrigues de Faria 103', 38.7032, -9.1786,
          'Converted industrial complex full of cafés, bookshops and street art.'),
        stop('20:00', 'Cervejaria Trindade', 'food', 60, 90, 'R. Nova da Trindade 20C', 38.7113, -9.1424,
          'Historic beer hall in a former convent, known for seafood and tiled walls.'),
      ],
    },
    {
      title: 'Trams, viewpoints and the riverside',
      neighborhood: 'Graça, Estrela & Cais do Sodré',
      activities: [
        stop('09:00', 'Ride Tram 28', 'transport', 6, 50, 'Praça Martim Moniz', 38.7166, -9.136,
          'The famous yellow tram rattles through Graça, Alfama and Baixa.', 'Board at Martim Moniz, the first stop, to get a seat.'),
        stop('10:30', 'Miradouro da Senhora do Monte', 'sightseeing', 0, 30, 'Largo Monte', 38.7192, -9.1328,
          'Lisbon’s highest viewpoint and a quieter alternative to the busy ones.'),
        stop('12:30', 'Mercado de Campo de Ourique', 'food', 30, 75, 'R. Coelho da Rocha', 38.7178, -9.1648,
          'Neighborhood market hall where locals eat petiscos (small plates).'),
        stop('14:00', 'Basílica da Estrela', 'culture', 10, 45, 'Praça da Estrela', 38.713, -9.16,
          'Domed basilica. Climb to the roof, then relax in the Jardim da Estrela opposite.'),
        stop('16:30', 'Miradouro de São Pedro de Alcântara', 'sightseeing', 0, 45, 'R. de São Pedro de Alcântara', 38.7155, -9.1446,
          'Garden terrace facing the castle across the valley. Lovely in late-afternoon light.'),
        stop('19:30', 'Sol e Pesca', 'food', 45, 90, 'R. Nova do Carvalho 44', 38.7067, -9.1442,
          'Tiny bar in an old fishing-tackle shop serving tinned-fish plates on Pink Street.'),
      ],
    },
  ],
  localTips: [
    'Buy a rechargeable Viva Viagem card for metro, trams and buses; a 24-hour pass is the best deal for heavy tram days.',
    'Lisbon is hilly and the pavements are polished limestone. Wear shoes with grip.',
    'Tips aren’t expected, but rounding up or leaving 5–10% for good service is appreciated.',
    'Watch for pickpockets on Tram 28 and in Baixa crowds.',
  ],
  packingList: ['Comfortable walking shoes', 'Light layers for windy viewpoints', 'Sunscreen', 'Reusable water bottle', 'Small day bag'],
};

export function sampleTrip(): Trip {
  return {
    ...finalizeTrip(draft, request, { id: 'sample-lisbon', createdAt: '2026-01-01T00:00:00.000Z' }),
    isSample: true,
  };
}
