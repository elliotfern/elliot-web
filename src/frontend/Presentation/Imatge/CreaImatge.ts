import type { Imatge } from '../../Domain/Imatge/Entity/Imatge';
import { ImatgeApiRepository } from '../../Infrastructure/Api/Imatge/ImatgeApiRepository';
import { CreateImatge } from '../../Application/Imatge/Create/CreateImatge';
import type { CreateImatgeInput } from '../../Application/Imatge/Create/CreateImatgeInput';
import { FormBuilder } from '../Components/Form/FormBuilder';
import type { FormConfig } from '../Components/Form/Types/FormConfig';

function mostrarError(container: HTMLElement, message: string): void {
  const alert = document.createElement('div');

  alert.className = 'alert alert-danger';
  alert.textContent = message;

  container.replaceChildren(alert);
}

function mostrarExit(container: HTMLElement, imatge: Imatge): void {
  const alert = document.createElement('div');
  const link = document.createElement('a');

  alert.className = 'alert alert-success';
  alert.textContent = 'La imatge s’ha creat correctament. ';

  link.href = `/gestio/auxiliars/fitxa-imatge/${encodeURIComponent(imatge.id)}`;
  link.className = 'alert-link';
  link.textContent = 'Veure la fitxa de la imatge';

  alert.appendChild(link);
  container.replaceChildren(alert);
}

function obtenirText(formData: FormData, name: string): string {
  const value = formData.get(name);

  return typeof value === 'string' ? value.trim() : '';
}

function crearConfiguracio(): FormConfig {
  return {
    id: 'formCreaImatge',
    title: 'Crear imatge',
    submitLabel: 'Crear imatge',
    fields: [
      {
        name: 'imatge',
        label: 'Nom de la imatge',
        type: 'text',
        required: true,
        maxLength: 255,
        colClass: 'col-12 col-md-6',
      },
      {
        name: 'tipus',
        label: 'Tipus d’imatge',
        type: 'select',
        required: true,
        placeholder: 'Selecciona un tipus',
        colClass: 'col-12 col-md-6',
        options: [
          { value: 'persona', label: 'Persona' },
          { value: 'biblioteca-llibre', label: 'Biblioteca - Llibre' },
          { value: 'historia-imatge', label: 'Història - Imatge' },
          { value: 'historia-esdeveniment', label: 'Història - Esdeveniment' },
          { value: 'historia-curs', label: 'Història - Curs' },
          { value: 'historia-organitzacio', label: 'Història - Organització' },
          { value: 'cinema-serie', label: 'Cinema - Sèrie' },
          { value: 'cinema-pelicula', label: 'Cinema - Pel·lícula' },
          { value: 'viatge', label: 'Viatge' },
          { value: 'historia-mapa', label: 'Història - Mapa' },
          { value: 'blog', label: 'Blog' },
          { value: 'historia-infografia', label: 'Història - Infografia' },
          { value: 'historia-cronologia', label: 'Història - Cronologia' },
          { value: 'viatge-espai', label: 'Viatge - Espai' },
          { value: 'usuaris-avatar', label: 'Usuaris - Avatar' },
          { value: 'icones', label: 'Icones' },
          { value: 'logos-empreses', label: 'Logotips d’empreses' },
          { value: 'galeria-imatges', label: 'Galeria d’imatges' },
        ],
      },
      {
        name: 'data_imatge',
        label: 'Data de la imatge',
        type: 'date',
        colClass: 'col-12 col-md-4',
        helpText: 'Indica una data concreta o, alternativament, un any.',
      },
      {
        name: 'any',
        label: 'Any',
        type: 'number',
        min: 1,
        max: 9999,
        step: 1,
        colClass: 'col-12 col-md-4',
        helpText: 'No cal indicar-lo si has introduït una data.',
      },
      {
        name: 'fitxer',
        label: 'Fitxer de la imatge',
        type: 'file',
        required: true,
        accept: 'image/jpeg,image/png,image/gif',
        colClass: 'col-12',
        helpText: 'Formats admesos: JPEG, PNG i GIF.',
      },
    ],
  };
}

function validarDataIAny(formData: FormData): string | null {
  const dataImatge = obtenirText(formData, 'data_imatge');
  const any = obtenirText(formData, 'any');

  if (dataImatge !== '' && any !== '') {
    return 'Has d’indicar una data o un any, però no tots dos alhora.';
  }

  if (any !== '') {
    const valorAny = Number(any);

    if (!Number.isInteger(valorAny) || valorAny < 1 || valorAny > 9999) {
      return 'L’any ha de ser un nombre enter entre 1 i 9999.';
    }
  }

  return null;
}

async function crearInput(formData: FormData): Promise<CreateImatgeInput> {
  const imatge = obtenirText(formData, 'imatge');
  const tipus = obtenirText(formData, 'tipus');
  const dataImatge = obtenirText(formData, 'data_imatge');
  const any = obtenirText(formData, 'any');

  const fitxer = formData.get('fitxer');

  if (!(fitxer instanceof File) || fitxer.name === '') {
    throw new Error('Has de seleccionar un fitxer d’imatge.');
  }

  return {
    imatge,
    tipus,
    dataImatge: dataImatge !== '' ? dataImatge : null,
    any: any !== '' ? Number(any) : null,
    fitxer: {
      name: fitxer.name,
      mimeType: fitxer.type,
      content: await fitxer.arrayBuffer(),
    },
  };
}

export async function creaImatge(): Promise<void> {
  const container = document.getElementById('CreaImatge');

  if (!container) {
    console.error('No s’ha trobat el contenidor CreaImatge.');
    return;
  }

  container.replaceChildren();

  const repository = new ImatgeApiRepository();
  const createImatge = new CreateImatge(repository);
  const formBuilder = new FormBuilder();

  try {
    formBuilder.render(container, crearConfiguracio(), async (formData) => {
      const errorValidacio = validarDataIAny(formData);

      if (errorValidacio !== null) {
        return {
          fieldErrors: {
            data_imatge: errorValidacio,
            any: errorValidacio,
          },
        };
      }

      try {
        const input = await crearInput(formData);
        const imatge = await createImatge.execute(input);

        mostrarExit(container, imatge);
      } catch (error) {
        console.error('Error creant la imatge:', error);

        return {
          formError: error instanceof Error ? error.message : 'No s’ha pogut crear la imatge.',
        };
      }
    });
  } catch (error) {
    console.error('Error inicialitzant el formulari:', error);

    mostrarError(container, 'No s’ha pogut inicialitzar el formulari de creació.');
  }
}
