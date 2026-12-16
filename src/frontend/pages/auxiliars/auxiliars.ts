import { formCiutat } from '../../Presentation/Ciutat/FormCiutat';
import { taulaLlistatCiutats } from '../../Presentation/Ciutat/TaulaLlistatCiutats';
import { formPais } from '../../Presentation/Pais/FormPais';
import { taulaLlistatPaisos } from '../../Presentation/Pais/TaulaLlistatPaisos';
import { getPageType } from '../../utils/urlPath';
import { formSubTema } from '../adreces/formSubTema';
import { formTema } from '../adreces/formTema';
import { taulaLlistatSubTemes } from '../adreces/taulaLlistatSubTemes';
import { taulaLlistatTemes } from '../adreces/taulaLlistatTemes';
import { fitxaGaleriaImatge } from './fitxaGaleriaImatges';
import { fitxaImatge } from './../../Presentation/Imatge/FitxaImatge';

import { formGaleriaImatges } from './formGaleriaImatges';
import { formGrupPersones } from './formGrupPersones';
import { creaImatge } from './../../Presentation/Imatge/CreaImatge';
import { modificaImatge } from './../../Presentation/Imatge/ModificaImatge';
import { taulaLlistatGrupsPersones } from './llistatGrup';

import { taulaLlistatGaleriaImatges } from './taulaLlistatGaleriaImatges';
import { taulaLlistatImatges } from './../../Presentation/Imatge/TaulaLlistatImatges';

const url = window.location.href;
const pageType = getPageType(url);

export function auxiliars() {
  const id = pageType[3];
  if ([pageType[2]].includes('llistat-imatges')) {
    void taulaLlistatImatges();
  } else if ([pageType[2]].includes('nova-imatge')) {
    void creaImatge();
  } else if ([pageType[2]].includes('modifica-imatge')) {
    void modificaImatge(id);
  } else if ([pageType[2]].includes('nova-galeria-imatges')) {
    formGaleriaImatges(false);
  } else if ([pageType[2]].includes('modifica-galeria-imatges')) {
    formGaleriaImatges(true, id);
  } else if ([pageType[2]].includes('fitxa-galeria-imatges')) {
    fitxaGaleriaImatge(id);
  } else if ([pageType[2]].includes('llistat-galeries-imatges')) {
    taulaLlistatGaleriaImatges();
  } else if ([pageType[2]].includes('fitxa-imatge')) {
    fitxaImatge(id);
  } else if ([pageType[2]].includes('nova-ciutat')) {
    formCiutat(false);
  } else if ([pageType[2]].includes('modifica-ciutat')) {
    formCiutat(true, id);
  } else if ([pageType[2]].includes('llistat-ciutats')) {
    taulaLlistatCiutats();
  } else if ([pageType[2]].includes('llistat-paisos')) {
    taulaLlistatPaisos();
  } else if ([pageType[2]].includes('nou-pais')) {
    formPais(false);
  } else if ([pageType[2]].includes('modifica-pais')) {
    formPais(true, id);
  } else if (pageType[2] === 'nou-grup') {
    formGrupPersones(false);
  } else if (pageType[2] === 'modifica-grup') {
    formGrupPersones(true, id);
  } else if (pageType[2] === 'llistat-grups') {
    taulaLlistatGrupsPersones();
  } else if (pageType[2] === 'llistat-temes') {
    console.log('hola');
    taulaLlistatTemes();
  } else if (pageType[2] === 'llistat-subtemes') {
    taulaLlistatSubTemes();
  } else if (pageType[2] === 'modifica-tema') {
    formTema(true, id);
  } else if (pageType[2] === 'nou-tema') {
    formTema(false);
  } else if (pageType[2] === 'modifica-subtema') {
    formSubTema(true, id);
  } else if (pageType[2] === 'nou-subtema') {
    formSubTema(false);
  }
}
