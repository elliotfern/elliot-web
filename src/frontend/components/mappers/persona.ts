import { formatData } from '../../utils/formataData';
import { PersonaView } from '../../types/PersonaView';
import { Carrec } from '../../types/Carrec';
import { Esdeveniment } from '../../types/Esdeveniment';

// -------------------------
// API TYPES
// -------------------------

interface PaisApi {
  id: string;
  pais: string;
}

interface ImatgeApi {
  id: string;
  imatge: string;
  fitxer: string;
  extension: string;
  tipus: string;
  data_imatge: string | null;
  any: number | null;
  date_created: string;
  date_modified: string | null;
}

interface CiutatApi {
  id: string;
  ciutat: string;
  descripcio: string;
  pais: PaisApi | null;
}

export interface PersonaApi {
  id: string;
  nom: string | null;
  cognoms: string | null;
  slug: string;
  sexe: string;

  dia_naixement: number | null;
  mes_naixement: number | null;
  any_naixement: number | null;

  dia_defuncio: number | null;
  mes_defuncio: number | null;
  any_defuncio: number | null;

  pais_autor_id: string | null;
  imatge_id: string;
  ciutat_naixement_id: string | null;
  ciutat_defuncio_id: string | null;

  pais_autor: PaisApi | null;
  imatge: ImatgeApi | null;
  ciutat_naixement: CiutatApi | null;
  ciutat_defuncio: CiutatApi | null;

  web: string | null;
  descripcio: string | null;

  created_at: string | null;
  updated_at: string | null;

  carrecs?: Carrec[];
  esdeveniments?: Esdeveniment[];

  grups: {
    id: string;
    nom: string;
  }[];
}

// -------------------------
// CONSTANTS
// -------------------------

const MEDIA_BASE_URL = 'https://media.elliot.cat/img';

// -------------------------
// SAFE DATE
// -------------------------

function getGenereLabel(sexe: string): string {
  switch (sexe) {
    case 'home':
      return 'Home';

    case 'dona':
      return 'Dona';

    default:
      return '';
  }
}

function safeDate(date?: string | null): string {
  return date ? formatData(date) : '';
}

const mesosCatala = ['gener', 'febrer', 'març', 'abril', 'maig', 'juny', 'juliol', 'agost', 'setembre', 'octubre', 'novembre', 'desembre'];

function calcularEdad(persona: PersonaView): number | null {
  const anyNaixement = persona.anyNaixement;

  if (anyNaixement == null || anyNaixement === 0) {
    return null;
  }

  const anyDefuncio = persona.anyDefuncio != null && persona.anyDefuncio !== 0 ? persona.anyDefuncio : new Date().getFullYear();

  if (anyDefuncio < anyNaixement) {
    return null;
  }

  // No existeix l'any zero: de 1 aC a 1 dC transcorre un any.
  const creuaEra = anyNaixement < 0 && anyDefuncio > 0;

  return anyDefuncio - anyNaixement - (creuaEra ? 1 : 0);
}

function formatDataPersona(any?: number | null, mes?: number | null, dia?: number | null): string {
  if (any === null || any === undefined || any === 0) {
    return '';
  }

  const anyFormatat = any < 0 ? `${Math.abs(any)} adC` : String(any);

  if (dia && mes && mes > 0 && mes <= 12) {
    return `${dia} ${mesosCatala[mes - 1]} ${anyFormatat}`;
  }

  return anyFormatat;
}

// -------------------------
// IMAGE URL
// -------------------------

function obtenirUrlImatge(imatge: ImatgeApi | null): string {
  if (!imatge) return '';

  return `${MEDIA_BASE_URL}/${imatge.tipus}/${imatge.fitxer}.${imatge.extension}`;
}

// -------------------------
// 1. API → VIEW
// -------------------------

export function mapPersona(api: PersonaApi): PersonaView {
  const nom = api.nom ?? '';
  const cognoms = api.cognoms ?? '';

  return {
    id: api.id,
    slug: api.slug,

    nom,
    cognoms,

    img: obtenirUrlImatge(api.imatge),
    imatge: `${nom} ${cognoms}`.trim(),

    web: api.web ?? '',
    descripcio: api.descripcio ?? '',

    dateCreated: api.created_at,
    dateModified: api.updated_at,

    anyNaixement: api.any_naixement,
    anyDefuncio: api.any_defuncio,
    mesNaixement: api.mes_naixement,
    diaNaixement: api.dia_naixement,

    mesDefuncio: api.mes_defuncio,
    diaDefuncio: api.dia_defuncio,

    ciutatNaixement: api.ciutat_naixement?.ciutat ?? null,
    ciutatDefuncio: api.ciutat_defuncio?.ciutat ?? null,

    paisAutor: api.pais_autor?.pais ?? '',
    sexe_id: api.sexe,

    grupsText: '',
    grups: api.grups?.map((grup) => grup.nom) ?? [],
    carrecs: api.carrecs ?? [],
    esdeveniments: api.esdeveniments ?? [],
  };
}

// -------------------------
// 2. VIEW → FITXA UI
// -------------------------

export function mapPersonaToFitxa(persona: PersonaView) {
  const fullName = `${persona.nom} ${persona.cognoms}`.trim();
  const edad = calcularEdad(persona);

  const dataNaixement = formatDataPersona(persona.anyNaixement, persona.mesNaixement, persona.diaNaixement);

  const dataDefuncio = formatDataPersona(persona.anyDefuncio, persona.mesDefuncio, persona.diaDefuncio);

  const naixement = dataNaixement ? `${dataNaixement}${persona.ciutatNaixement ? ` (${persona.ciutatNaixement})` : ''}${edad !== null && (persona.anyDefuncio == null || persona.anyDefuncio === 0) ? ` - ${edad} anys` : ''}` : '';

  const defuncio = dataDefuncio && persona.anyNaixement != null && persona.anyNaixement !== 0 ? `${dataDefuncio}${persona.ciutatDefuncio ? ` (${persona.ciutatDefuncio})` : ''}${edad !== null ? ` - ${edad} anys` : ''}` : '';

  const fields = [
    {
      label: 'Nom complet',
      value: fullName,
    },
    {
      label: 'Dades de naixement',
      value: naixement,
    },
  ];

  if (defuncio) {
    fields.push({
      label: 'Dades de defunció',
      value: defuncio,
    });
  }

  fields.push(
    {
      label: 'País/nacionalitat',
      value: persona.paisAutor,
    },
    {
      label: 'Gènere',
      value: getGenereLabel(persona.sexe_id),
    },
    ...(persona.grups.length
      ? [
          {
            label: 'Grups',
            value: persona.grups.map((grup) => `<span class="badge bg-secondary me-1 mb-1">${grup}</span>`).join(''),
          },
        ]
      : []),
    {
      label: 'Més informació',
      value: persona.web ? `<a href="${persona.web}" target="_blank" rel="noopener noreferrer">Enllaç extern</a>` : '',
    }
  );

  return {
    title: fullName,

    image: persona.img
      ? {
          src: persona.img,
          imatge: persona.imatge,
        }
      : undefined,

    fields,
    description: persona.descripcio,
    dateCreated: safeDate(persona.dateCreated),
    dateModified: safeDate(persona.dateModified),
  };
}
