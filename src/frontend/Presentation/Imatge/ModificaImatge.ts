import type { Imatge } from '../../Domain/Imatge/Entity/Imatge';
import { ImatgeApiRepository } from '../../Infrastructure/Api/Imatge/ImatgeApiRepository';
import { GetImatge } from '../../Application/Imatge/Get/GetImatge';
import { UpdateImatge } from '../../Application/Imatge/Update/UpdateImatge';
import type { UpdateImatgeInput } from '../../Application/Imatge/Update/UpdateImatgeInput';
import { FormBuilder } from '../Components/Form/FormBuilder';
import type { FormConfig } from '../Components/Form/Types/FormConfig';

function mostrarError(container: HTMLElement, message: string): void {
  const alert = document.createElement('div');

  alert.className = 'alert alert-danger';
  alert.textContent = message;

  container.replaceChildren(alert);
}

function mostrarExit(container: HTMLElement, id: string): void {
  const alert = document.createElement('div');
  const link = document.createElement('a');

  alert.className = 'alert alert-success';

  alert.textContent = 'La imatge s’ha actualitzat correctament. ';

  link.href = `/gestio/auxiliars/fitxa-imatge/${encodeURIComponent(id)}`;
  link.className = 'alert-link';
  link.textContent = 'Tornar a la fitxa de la imatge';

  alert.appendChild(link);
  container.replaceChildren(alert);
}

function obtenirText(formData: FormData, name: string): string {
  const value = formData.get(name);

  return typeof value === 'string' ? value.trim() : '';
}

function crearConfiguracio(imatge: Imatge): FormConfig {
  return {
    id: 'formModificaImatge',
    title: 'Modificar imatge',
    submitLabel: 'Desar modificacions',
    fields: [
      {
        name: 'imatge',
        label: 'Nom de la imatge',
        type: 'text',
        required: true,
        maxLength: 255,
        defaultValue: imatge.imatge,
        colClass: 'col-12 col-md-6',
      },
      {
        name: 'tipus',
        label: 'Tipus d’imatge',
        type: 'select',
        required: true,
        defaultValue: imatge.tipus,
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
        defaultValue: imatge.data_imatge ?? '',
        helpText: 'Indica una data concreta o, alternativament, un any.',
        colClass: 'col-12 col-md-4',
      },
      {
        name: 'any',
        label: 'Any',
        type: 'number',
        min: 1,
        max: 9999,
        step: 1,
        defaultValue: imatge.any !== null ? String(imatge.any) : '',
        helpText: 'No cal indicar-lo si has introduït una data.',
        colClass: 'col-12 col-md-4',
      },
      {
        name: 'fitxer',
        label: 'Substituir fitxer',
        type: 'file',
        accept: 'image/jpeg,image/png,image/gif',
        helpText: 'Opcional. Si no selecciones cap fitxer, es conservarà l’actual.',
        colClass: 'col-12',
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

async function crearInputActualitzacio(formData: FormData): Promise<UpdateImatgeInput> {
  const imatge = obtenirText(formData, 'imatge');
  const tipus = obtenirText(formData, 'tipus');
  const dataImatge = obtenirText(formData, 'data_imatge');
  const any = obtenirText(formData, 'any');

  const input: UpdateImatgeInput = {
    imatge,
    tipus,
    dataImatge: dataImatge !== '' ? dataImatge : null,
    any: any !== '' ? Number(any) : null,
  };

  const fitxer = formData.get('fitxer');

  if (fitxer instanceof File && fitxer.name !== '') {
    input.fitxer = {
      name: fitxer.name,
      mimeType: fitxer.type,
      content: await fitxer.arrayBuffer(),
    };
  }

  return input;
}

export async function modificaImatge(id: string): Promise<void> {
  const container = document.getElementById('ModificaImatge');

  if (!container) {
    console.error('No s’ha trobat el contenidor ModificaImatge.');
    return;
  }

  if (!id.trim()) {
    mostrarError(container, 'No s’ha indicat cap identificador d’imatge.');
    return;
  }

  container.replaceChildren();

  const repository = new ImatgeApiRepository();
  const getImatge = new GetImatge(repository);
  const updateImatge = new UpdateImatge(repository);

  try {
    const imatge = await getImatge.execute(id);

    const formBuilder = new FormBuilder();
    const config = crearConfiguracio(imatge);

    formBuilder.render(container, config, async (formData) => {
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
        const input = await crearInputActualitzacio(formData);

        await updateImatge.execute(id, input);

        mostrarExit(container, id);
      } catch (error) {
        console.error('Error actualitzant la imatge:', error);

        return {
          formError: error instanceof Error ? error.message : 'No s’ha pogut actualitzar la imatge.',
        };
      }
    });
  } catch (error) {
    console.error('Error obtenint la imatge per modificar:', error);

    mostrarError(container, 'No s’ha pogut obtenir la informació de la imatge.');
  }
}
