import { renderDynamicTable } from '../../components/renderTaula/taulaRender';
import { registerDeleteCallback, initDeleteHandlers, registerDeleteHandler } from '../../Presentation/Components/Table/handleDelete';
import { getIsAdmin } from '../../services/auth/isAdmin';
import { TaulaDinamica } from '../../types/TaulaDinamica';
import { apiSymfony } from '../../Infrastructure/Api/Client/ApiClient';

interface PersonaGrup {
  id: string;
  nom: string;
}

interface PersonaGrupsResponse {
  grups: PersonaGrup[];
}

interface PersonaListadoResponseItem {
  id: string;
  nom: string | null;
  cognoms: string | null;
  slug: string;
  sexe: 'home' | 'dona';
  any_naixement: number | null;
  any_defuncio: number | null;
  grups: PersonaGrup[];
}

interface PersonaListado extends PersonaListadoResponseItem {
  grup: string[];
}

interface PersonaListadoResponse {
  persones: PersonaListadoResponseItem[];
}

interface PersonaPaginationMeta {
  page: number;
  limit: number;
  total: number;
  total_pages: number;
}

interface PersonaListadoParams {
  [key: string]: string | number | undefined;
  page: number;
  limit: number;
  grup_id?: string;
}

function isPersonaPaginationMeta(value: unknown): value is PersonaPaginationMeta {
  if (typeof value !== 'object' || value === null) {
    return false;
  }

  const meta = value as Record<string, unknown>;

  return typeof meta.page === 'number' && typeof meta.limit === 'number' && typeof meta.total === 'number' && typeof meta.total_pages === 'number';
}

function escapeHtml(value: string): string {
  return value.replace(/[&<>"']/g, (character: string): string => {
    const entities: Record<string, string> = {
      '&': '&amp;',
      '<': '&lt;',
      '>': '&gt;',
      '"': '&quot;',
      "'": '&#039;',
    };

    return entities[character] ?? character;
  });
}

function prepararPersona(persona: PersonaListadoResponseItem): PersonaListado {
  const grups = persona.grups ?? [];

  return {
    ...persona,
    grups,
    grup: grups.map((grup) => grup.nom),
  };
}

function crearSelectorGrups(grups: PersonaGrup[], reload: (page: number) => Promise<void>, selectedGroupId: string | null, onGroupChange: (groupId: string | null) => void): HTMLElement {
  const container = document.createElement('div');
  container.className = 'mb-3';

  const label = document.createElement('div');
  label.className = 'fw-semibold mb-2';
  label.textContent = 'Filtrar per grup';

  const buttons = document.createElement('div');
  buttons.className = 'd-flex flex-wrap gap-2';

  const buttonElements = new Map<string, HTMLButtonElement>();

  let activeGroupId = selectedGroupId;

  const actualitzarBotons = (): void => {
    buttonElements.forEach((button, groupId) => {
      const isActive = groupId === (activeGroupId ?? '');

      button.classList.toggle('btn-primary', isActive);
      button.classList.toggle('btn-outline-primary', !isActive);
    });
  };

  const crearBoto = (text: string, groupId: string | null): HTMLButtonElement => {
    const button = document.createElement('button');

    button.type = 'button';
    button.className = 'btn btn-sm d-flex align-items-center gap-2';
    button.textContent = text;

    const buttonKey = groupId ?? '';

    buttonElements.set(buttonKey, button);

    button.addEventListener('click', () => {
      if (activeGroupId === groupId) {
        return;
      }

      activeGroupId = groupId;

      onGroupChange(groupId);
      actualitzarBotons();

      void reload(1);
    });

    return button;
  };

  buttons.appendChild(crearBoto('Tots els grups', null));

  grups.forEach((grup) => {
    buttons.appendChild(crearBoto(grup.nom, grup.id));
  });

  actualitzarBotons();

  container.append(label, buttons);

  return container;
}

export async function taulaLlistatPersones(): Promise<void> {
  const isAdmin = await getIsAdmin();
  const reloadKey = 'reload-taula-persones';

  const grupsResponse = await apiSymfony.getResponse<PersonaGrupsResponse>('persones/grups');

  const grups = grupsResponse.data.grups;

  let selectedGroupId: string | null = null;

  const columns: TaulaDinamica<PersonaListado>[] = [
    {
      header: 'Nom i cognoms',
      field: 'nom',
      render: (_: unknown, row: PersonaListado) => {
        const nomComplet = [row.nom, row.cognoms].filter(Boolean).join(' ');

        return `<a href="/gestio/base-dades-persones/fitxa-persona/${encodeURIComponent(row.slug)}">
          ${escapeHtml(nomComplet)}
        </a>`;
      },
    },
    {
      header: 'Anys',
      field: 'any_naixement',
      render: (_: unknown, row: PersonaListado) => {
        const born = row.any_naixement ?? '';
        const died = row.any_defuncio;

        const diedText = died === null ? '' : ` - ${died}`;

        return `${born}${diedText}`;
      },
    },
    {
      header: 'Grup',
      field: 'grup',
      render: (_: unknown, row: PersonaListado) => {
        if (row.grups.length === 0) {
          return '';
        }

        return row.grups
          .map(
            (grup) => `
              <span class="badge bg-secondary me-1">
                ${escapeHtml(grup.nom)}
              </span>
            `
          )
          .join('');
      },
    },
  ];

  if (isAdmin) {
    columns.push({
      header: 'Accions',
      field: 'id',
      render: (_: unknown, row: PersonaListado) =>
        `<a href="/gestio/base-dades-persones/modifica-persona/${encodeURIComponent(row.slug)}">
          <button type="button" class="btn btn-warning btn-sm">Modifica</button>
        </a>`,
    });

    columns.push({
      header: '',
      field: 'id',
      render: (_: unknown, row: PersonaListado) => `
        <button
          type="button"
          class="delete-button btn btn-danger btn-sm"
          data-id="${row.id}"
          data-delete-handler="persona"
          data-reload-callback="${reloadKey}"
        >
          Elimina
        </button>
      `,
    });
  }

  renderDynamicTable<PersonaListado>({
    url: 'persones',
    containerId: 'taulaLlistatPersones',
    columns,
    filterKeys: ['nom', 'cognoms'],
    rowsPerPage: 15,

    serverPagination: {
      pageSize: 15,

      fetchPage: async (page, limit) => {
        const params: PersonaListadoParams = {
          page,
          limit,
        };

        if (selectedGroupId !== null) {
          params.grup_id = selectedGroupId;
        }

        const response = await apiSymfony.getResponse<PersonaListadoResponse>('persones', params);

        const pagination = response.meta.pagination;

        if (!isPersonaPaginationMeta(pagination)) {
          throw new Error('Metadades de paginació invàlides');
        }

        return {
          data: response.data.persones.map(prepararPersona),
          total: pagination.total,
          totalPages: pagination.total_pages,
        };
      },

      renderControls: (reload) =>
        crearSelectorGrups(grups, reload, selectedGroupId, (groupId) => {
          selectedGroupId = groupId;
        }),
    },
  });

  registerDeleteCallback(reloadKey, () => taulaLlistatPersones());

  registerDeleteHandler('persona', async (id: string): Promise<void> => {
    await apiSymfony.delete(`persona/${encodeURIComponent(id)}`);
  });

  initDeleteHandlers();
}
