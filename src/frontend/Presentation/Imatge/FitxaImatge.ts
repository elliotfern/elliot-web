import { Imatge } from '../../Domain/Imatge/Entity/Imatge';
import { ImatgeApiRepository } from '../../Infrastructure/Api/Imatge/ImatgeApiRepository';
import { GetImatge } from '../../Application/Imatge/Get/GetImatge';
import { getIsAdmin } from '../../services/auth/isAdmin';
import { Button } from '../Components/Button/Button';
import { DOMAIN_IMG } from '../../utils/urls';
import { formatData } from '../../utils/formataData';

function mostrarError(container: HTMLElement, message: string): void {
  const alert = document.createElement('div');

  alert.className = 'alert alert-danger';
  alert.textContent = message;

  container.replaceChildren(alert);
}

function crearParagraf(label: string, value: string): HTMLParagraphElement {
  const paragraph = document.createElement('p');
  const strong = document.createElement('strong');

  strong.textContent = `${label}: `;
  paragraph.append(strong, document.createTextNode(value));

  paragraph.className = 'card-text';

  return paragraph;
}

function construirUrlImatge(imatge: Imatge): string {
  const baseUrl = DOMAIN_IMG.replace(/\/+$/, '');

  const tipus = encodeURIComponent(imatge.tipus);
  const fitxer = encodeURIComponent(imatge.fitxer);
  const extension = encodeURIComponent(imatge.extension);

  return `${baseUrl}/img/${tipus}/${fitxer}.${extension}`;
}

function crearVistaImatge(imatge: Imatge): HTMLElement {
  const column = document.createElement('div');
  const link = document.createElement('a');
  const image = document.createElement('img');

  const imageUrl = construirUrlImatge(imatge);

  column.className = 'col-md-5';

  link.href = imageUrl;
  link.target = '_blank';
  link.rel = 'noopener noreferrer';

  image.src = imageUrl;
  image.alt = imatge.imatge;
  image.className = 'img-fluid rounded-start';
  image.style.width = '100%';
  image.style.maxHeight = '500px';
  image.style.objectFit = 'contain';

  image.addEventListener(
    'error',
    () => {
      image.alt = 'No s’ha pogut carregar la imatge.';
      image.classList.add('d-none');

      const error = document.createElement('p');
      error.className = 'text-danger p-3';
      error.textContent = 'No s’ha pogut carregar la imatge.';

      column.appendChild(error);
    },
    { once: true }
  );

  link.appendChild(image);
  column.appendChild(link);

  return column;
}

function crearInformacioImatge(imatge: Imatge): HTMLElement {
  const column = document.createElement('div');
  const body = document.createElement('div');
  const title = document.createElement('h5');

  column.className = 'col-md-7';
  body.className = 'card-body';

  title.className = 'card-title';
  title.textContent = imatge.imatge;

  body.appendChild(title);

  body.appendChild(crearParagraf('Tipus', imatge.tipus));
  body.appendChild(crearParagraf('Fitxer', `${imatge.fitxer}.${imatge.extension}`));

  if (imatge.data_imatge) {
    body.appendChild(crearParagraf('Data de la imatge', formatData(imatge.data_imatge)));
  } else if (imatge.any !== null) {
    body.appendChild(crearParagraf('Any', String(imatge.any)));
  }

  body.appendChild(crearParagraf('Data de creació', formatData(imatge.date_created)));

  if (imatge.date_modified) {
    body.appendChild(crearParagraf('Darrera modificació', formatData(imatge.date_modified)));
  }

  column.appendChild(body);

  return column;
}

function renderitzarFitxa(container: HTMLElement, imatge: Imatge, isAdmin: boolean): void {
  const card = document.createElement('div');
  const row = document.createElement('div');
  const actions = document.createElement('div');

  card.className = 'card';
  row.className = 'row g-0';

  row.appendChild(crearVistaImatge(imatge));
  row.appendChild(crearInformacioImatge(imatge));

  card.appendChild(row);

  actions.className = 'd-flex flex-wrap gap-2 mt-3';

  if (isAdmin) {
    actions.appendChild(Button.edit('Modificar imatge', `/gestio/auxiliars/modifica-imatge/${encodeURIComponent(imatge.id)}`));
  }

  container.replaceChildren(card, actions);
}

export async function fitxaImatge(id: string): Promise<void> {
  const container = document.getElementById('FitxaImatge');

  if (!container) {
    console.error('No s’ha trobat el contenidor FitxaImatge.');
    return;
  }

  if (!id.trim()) {
    mostrarError(container, 'No s’ha indicat cap identificador d’imatge.');
    return;
  }

  container.replaceChildren();

  const repository = new ImatgeApiRepository();
  const getImatge = new GetImatge(repository);

  try {
    const [imatge, isAdmin] = await Promise.all([getImatge.execute(id), getIsAdmin()]);

    renderitzarFitxa(container, imatge, isAdmin);
  } catch (error) {
    console.error('Error obtenint la fitxa de la imatge:', error);

    mostrarError(container, 'No s’ha pogut obtenir la informació de la imatge.');
  }
}
