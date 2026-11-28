import { readFileSync } from 'node:fs';
import { join } from 'node:path';

import { describe, expect, it } from 'vitest';

/**
 * Lo que la navegación del celular (#139, ADR 0041) le pide al CSS de toda
 * la app, leído de los archivos: la barra de pestañas no tapa lo que recibe
 * el foco, con `viewport-fit=cover` nada queda bajo la isla ni las esquinas
 * del iPhone acostado, y Tailwind escanea todos los componentes.
 */
const read = (path: string) => readFileSync(join(__dirname, '..', path), 'utf8');
const style = (path: string) => read(path).split('<style scoped>')[1] ?? '';

const appCss = read('../css/app.css');
const mapCss = read('../css/map.css');
/** Lo que la barra le pide a toda página va en su CSS, que baja aparte del arranque. */
const tabBarCss = style('components/TabBar.vue');

describe('la barra de pestañas no tapa lo que recibe el foco (EVA-064, WCAG 2.4.11)', () => {
    it('toda página deja libre abajo el alto de la barra al llevar algo a la vista', () => {
        // En el CSS de la barra, que baja aparte: app.css viaja en el arranque.
        expect(tabBarCss).toMatch(/:global\(html\) \{\s*scroll-padding-bottom: var\(--veni-tabbar-space\);\s*\}/);
    });

    it('con la barra del pedido de la ficha, se suman las dos', () => {
        expect(style('components/OrderBar.vue')).toMatch(/:global\(html\.has-order-bar\) \{\s*scroll-padding-bottom: calc\([^;]*var\(--veni-tabbar-space, 0px\)\);/);
    });
});

describe('Tailwind escanea todos los componentes (EVA-065)', () => {
    it('no deja afuera ningún archivo de componente: solo las palabras que no son clases en ninguna plantilla', () => {
        expect(appCss).not.toMatch(/@source not '[^']*\.vue'/);
        const inline = /@source not inline\('([^']+)'\);/.exec(appCss)?.[1]?.split(/\s+/) ?? [];

        expect(inline).toEqual(expect.arrayContaining(['transition', 'backdrop-filter']));
    });
});

describe('márgenes laterales seguros con viewport-fit=cover (EVA-071)', () => {
    const safeX = /padding-inline: max\(1rem, env\(safe-area-inset-left\)\) max\(1rem, env\(safe-area-inset-right\)\);/;

    it('la cabecera y el pie usan el margen que respeta la isla y las esquinas', () => {
        expect(tabBarCss).toMatch(new RegExp(`:global\\(\\.veni-safe-x\\) \\{\\s*${safeX.source}`));

        const layout = read('layouts/AppLayout.vue');
        expect(layout.match(/class="[^"]*\bveni-safe-x\b/g)).toHaveLength(2);
    });

    it('el contenido de las páginas suma el margen del sistema a los lados; el mapa no', () => {
        expect(tabBarCss).toMatch(/:global\(\.veni-safe-inset\) \{\s*padding-inline: env\(safe-area-inset-left\) env\(safe-area-inset-right\);/);
        expect(read('layouts/AppLayout.vue')).toMatch(/<main[^>]*:class="immersive \? 'relative min-h-0' : 'veni-safe-inset'"/);
    });

    it('la cabecera chica y la barra de pestañas respetan los dos lados', () => {
        expect(style('components/CompactHeader.vue')).toMatch(/\.compact-header \{[^}]*padding: env\(safe-area-inset-top\) max\(1rem, env\(safe-area-inset-right\)\) 0 max\(0\.5rem, env\(safe-area-inset-left\)\);/);
        expect(tabBarCss).toMatch(
            /\.tabbar \{[^}]*padding: 0 max\(0\.75rem, env\(safe-area-inset-right\)\) calc\(0\.5rem \+ env\(safe-area-inset-bottom\)\) max\(0\.75rem, env\(safe-area-inset-left\)\);/,
        );
    });

    it('los botones y la atribución del mapa no quedan bajo la isla del iPhone acostado (ADR 0003)', () => {
        expect(mapCss).toMatch(/\.maplibregl-ctrl-top-left,\s*\.maplibregl-ctrl-bottom-left \{\s*left: env\(safe-area-inset-left, 0px\);/);
        expect(mapCss).toMatch(/\.maplibregl-ctrl-top-right,\s*\.maplibregl-ctrl-bottom-right \{\s*right: env\(safe-area-inset-right, 0px\);/);
    });

    it('el panel al costado (side:) empieza después de la isla', () => {
        expect(read('pages/Home.vue')).toMatch(/floating: \{[^}]*sheet: '[^']*\bveni-safe-side\b/);
        expect(tabBarCss).toMatch(/@media \(width >= 48rem\), \(width >= 30rem\) and \(height < 32rem\) \{\s*:global\(\.veni-safe-side\) \{\s*left: max\(1rem, env\(safe-area-inset-left\)\);/);
    });
});

describe('el aviso de «¿Dónde estoy?» con el panel al costado', () => {
    it('en un celular acostado va abajo, sin tapar la cabecera del panel ni la barra de pestañas', () => {
        const rule =
            /@media \(pointer: coarse\) and \(hover: none\) and \(width >= 30rem\) and \(width < 48rem\) and \(height < 32rem\) \{\s*\[data-sheet\] ~ \* \.veni-locate-notice \{([^}]*)\}/.exec(mapCss)?.[1] ?? '';

        expect(rule).toMatch(/top: auto;/);
        expect(rule).toMatch(/bottom: calc\(var\(--veni-tabbar-space\) \+ var\(--veni-update-prompt-space, 0px\) \+ 8px\);/);
        expect(rule).toMatch(/max-height: max\(/);
        expect(rule).toMatch(/overflow-y: auto;/);
    });
});

describe('el aviso de «¿Dónde estoy?» con el panel cerrado', () => {
    it('en un celular acostado sube sobre «Mostrar el panel», sin llegar a la cabecera', () => {
        const block = mapCss.split('@media (pointer: coarse) and (hover: none) and (width >= 30rem) and (width < 48rem) and (height < 32rem) {')[1] ?? '';
        const rule = /\[data-panel-show\] ~ \* \.veni-locate-notice \{([^}]*)\}/.exec(block)?.[1] ?? '';

        expect(rule).toMatch(/bottom: calc\(var\(--veni-tabbar-space\) \+ var\(--veni-update-prompt-space, 0px\) \+ var\(--veni-touch-min\) \+ 8px\);/);
        expect(rule).toMatch(/max-height: max\(.* - var\(--veni-touch-min\)\);/);
        // Después de la regla del panel abierto: pesan igual y gana la última.
        expect(block.indexOf('[data-panel-show] ~')).toBeGreaterThan(block.indexOf('[data-sheet] ~'));
    });
});

describe('el crédito compacto abajo a la derecha, junto al panel del inicio', () => {
    it('sube sobre la barra de pestañas y el aviso de versión nueva, y no se mete debajo del panel', () => {
        const rule = /\[data-sheet\] ~ \* \.maplibregl-ctrl-bottom-right \.maplibregl-ctrl\.veni-attrib \{([^}]*)\}/.exec(mapCss)?.[1] ?? '';

        expect(rule).toMatch(/flex-direction: row-reverse;/);
        expect(rule).toMatch(/margin-bottom: calc\(var\(--veni-tabbar-space\) \+ var\(--veni-update-prompt-space, 0px\) \+ 8px\);/);
        expect(rule).toMatch(/max-width: calc\(100vw - 25rem - 18px\);/);
    });
});

describe('la lista a pantalla completa ocupa todo el ancho, también donde el panel va al costado', () => {
    const full = '[data-sheet]:has(> [data-sheet-body] > :is([data-full-list], [data-list-loading]))';
    const side = '@media (width >= 48rem), (width >= 30rem) and (height < 32rem) {';
    /** El CSS con los espacios y saltos de línea en uno solo, para compararlo como texto. */
    const flat = (css: string) => css.replace(/\s+/g, ' ');

    it('suelta el ancho y el tope que el panel trae al costado', () => {
        // Lo que habría que soltar: si el inicio cambia estas utilidades, revisar la regla.
        const home = read('pages/Home.vue');
        expect(home).toContain('side:w-[calc(100%_-_2rem)]');
        expect(home).toContain('side:max-w-sm');

        const rule = flat(tabBarCss).split(`:global(${full}) {`)[1]?.split('}')[0] ?? '';

        expect(rule).toContain('inset: 0;');
        expect(rule).toContain(' width: auto;');
        expect(rule).toContain('max-width: none;');
    });

    it('con ancho de sobra, centra la lista y sus siluetas sin angostar lo que se desplaza', () => {
        const wide = flat(tabBarCss).split(side)[1] ?? '';
        const column = wide.split(`:global(${full} [data-full-list] > :has(> [data-list-head])), :global(${full} [data-list-loading]) {`)[1]?.split('}')[0] ?? '';

        expect(column).toContain('margin-inline: 0;');
        expect(column).toContain('padding-inline: max(1.5rem, 50% - 21rem);');
    });

    it('deja a la vista el aviso de datos guardados, arriba, sin tapar el título ni el buscador', () => {
        const css = flat(tabBarCss);

        expect(css).toContain(`:global(${full} ~ :not([data-stale])) { visibility: hidden; }`);

        const notice = css.split(`:global(${full} ~ [data-stale]) {`)[1]?.split('}')[0] ?? '';
        expect(notice).toContain('z-index: 21;');
        expect(notice).toContain('translate: 0 -3.75rem;');

        // La lista empieza debajo de donde queda el aviso (lo que sube, se descuenta).
        expect(css).toContain(`:global(${full}:has(~ [data-stale])) { padding-top: max(env(safe-area-inset-top), calc(var(--veni-stale-bottom, 0px) - 3.75rem)); }`);
    });

    it('el aviso de versión nueva no tapa filas: la lista deja su lugar abajo', () => {
        const rule = flat(tabBarCss).split(`:global(${full}) {`)[1]?.split('}')[0] ?? '';

        expect(rule).toContain('calc(var(--veni-tabbar-space) + var(--veni-update-prompt-space, 0px))');
    });

    it('las píldoras de los filtros pasan de fila en vez de cortarse', () => {
        expect(flat(style('components/FilterControls.vue'))).toContain(`${side} .filter-chips { flex-wrap: wrap; overflow-x: visible; }`);
    });
});
