import type { Map as MapLibreMap } from 'maplibre-gl';
import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

import { stubMedia } from '@/testing/media';
import * as fake from '@/testing/maplibre';

import { addAttribution, SIDE_QUERY } from './attribution';

let host: HTMLElement;

beforeEach(() => {
    vi.useFakeTimers();
    fake.reset();
    stubMedia();
    host = document.createElement('div');
    document.body.append(host);
});

afterEach(() => {
    host.remove();
    vi.useRealTimers();
    vi.unstubAllGlobals();
});

function setUp() {
    const map = new fake.Map({ container: host, center: [-76.15, 4.41], zoom: 13 });
    addAttribution(map as unknown as MapLibreMap, () => new fake.NavigationControl(), { button: 'Créditos', credit: '© OSM' });
    const current = () => host.querySelector<HTMLButtonElement>('.veni-attrib-button') as HTMLButtonElement;

    return { map, button: current(), current, open: () => current().getAttribute('aria-expanded') === 'true' };
}

/** El plazo, con el margen de las dos miradas: la que empieza a contar y la que lo cumple. */
const SHOWN = 5500;

describe('el crédito compacto se pliega solo', () => {
    it('a los 5 segundos de cargar, sin que nadie toque el mapa (guía de atribución de la OSMF)', () => {
        const { open } = setUp();

        vi.advanceTimersByTime(4999);
        expect(open()).toBe(true);

        vi.advanceTimersByTime(SHOWN - 4999);
        expect(open()).toBe(false);
    });

    it('abierto con el botón «i», se queda abierto', () => {
        const { button, open } = setUp();

        button.click();
        button.click();
        vi.advanceTimersByTime(60_000);

        expect(open()).toBe(true);
    });

    it('con el foco en el crédito no se pliega: el enlace no desaparece bajo los dedos', () => {
        const { open } = setUp();
        host.querySelector<HTMLAnchorElement>('.veni-attrib-text a')?.focus();

        vi.advanceTimersByTime(60_000);

        expect(open()).toBe(true);
    });
});

describe('el plazo cuenta desde que el crédito de verdad se ve', () => {
    it('con el mapa oculto (cargando, o bajo la lista a pantalla completa) no corre', () => {
        host.style.visibility = 'hidden';
        const { open } = setUp();

        vi.advanceTimersByTime(60_000);
        expect(open()).toBe(true);

        host.style.visibility = '';
        vi.advanceTimersByTime(4999);
        expect(open()).toBe(true);

        vi.advanceTimersByTime(SHOWN - 4999);
        expect(open()).toBe(false);
    });

    it('si se oculta antes de cumplirse, al volver empieza de nuevo', () => {
        const { open } = setUp();

        vi.advanceTimersByTime(4000);
        host.style.visibility = 'hidden';
        vi.advanceTimersByTime(10_000);
        host.style.visibility = '';
        vi.advanceTimersByTime(4999);
        expect(open()).toBe(true);

        vi.advanceTimersByTime(SHOWN - 4999);
        expect(open()).toBe(false);
    });

    it('con el esqueleto de «Cargando el mapa…» encima no corre', () => {
        const section = document.createElement('section');
        const skeleton = document.createElement('div');
        skeleton.setAttribute('data-map-skeleton', '');
        document.body.append(section);
        section.append(host, skeleton);
        const { open } = setUp();

        vi.advanceTimersByTime(60_000);
        expect(open()).toBe(true);

        skeleton.remove();
        vi.advanceTimersByTime(SHOWN);
        expect(open()).toBe(false);
        section.remove();
    });

    it('quitado el control, no queda ningún temporizador', () => {
        const { map } = setUp();

        map.removeControl(map.controls[0] as never);

        expect(vi.getTimerCount()).toBe(0);
    });

    it('al cruzar 768 px el control se arma de nuevo, abajo a la derecha, y su plazo empieza de cero', () => {
        const media = stubMedia();
        const { map, current, open } = setUp();
        const first = current();
        vi.advanceTimersByTime(4000);

        media.change((query) => query === SIDE_QUERY);

        expect(current()).not.toBe(first);
        expect(first.isConnected).toBe(false);
        expect(map.controls).toHaveLength(1);
        expect(current().closest('.maplibregl-ctrl-bottom-right')).not.toBeNull();
        expect(vi.getTimerCount()).toBe(1);
        vi.advanceTimersByTime(4999);
        expect(open()).toBe(true);

        vi.advanceTimersByTime(SHOWN - 4999);
        expect(open()).toBe(false);
    });
});
