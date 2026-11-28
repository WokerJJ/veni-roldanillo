import { readFileSync } from 'node:fs';

import { compileStyle, parse } from 'vue/compiler-sfc';
import { describe, expect, it } from 'vitest';

/**
 * El CSS `scoped` como lo compila Vue (BUG-033). `:global(x) .y` no queda
 * «x .y con .y del componente»: Vue descarta lo que sigue al `:global()` y
 * escribe la regla para `x` solo, que pisa la página entera. Lo que va detrás
 * de un ancestro global se escribe sin `:global()` (`x .y`): Vue le pone el
 * atributo del componente a `.y`, el último selector.
 */
const ID = 'data-v-prueba';
const SCOPE = `[${ID}]`;

/** Los selectores de los `<style scoped>` de un componente, ya compilados (sin los de @keyframes). */
function compiledSelectors(file: string): string[] {
    const { descriptor } = parse(readFileSync(file, 'utf8'), { filename: file });

    return descriptor.styles
        .filter((style) => style.scoped)
        .flatMap((style) => {
            const { code, errors } = compileStyle({ source: style.content, filename: file, id: ID, scoped: true });
            expect(errors).toEqual([]);
            const css = code.replace(/\/\*[\s\S]*?\*\//g, '').replace(/@keyframes[^{]*\{(?:[^{}]*\{[^{}]*\})*[^{}]*\}/g, '');

            return [...css.matchAll(/([^{}]+)\{[^{}]*\}/g)]
                .map(([, selector]) => (selector ?? '').trim())
                .filter((selector) => selector !== '' && !selector.startsWith('@'))
                .flatMap((selector) => selector.split(',').map((part) => part.trim()));
        });
}

/**
 * Las declaraciones de una regla como la compila Vue, leídas del árbol de
 * postcss y no del texto: no dependen de espacios, orden ni comentarios
 * (EVA-050). `media` es el `@media` que la contiene, o null si va suelta.
 */
function declarations(file: string, selector: string, media: string | null = null): Record<string, string> {
    const { descriptor } = parse(readFileSync(file, 'utf8'), { filename: file });
    const found: Record<string, string> = {};

    for (const style of descriptor.styles) {
        const { rawResult, errors } = compileStyle({ source: style.content, filename: file, id: ID, scoped: style.scoped === true });
        expect(errors).toEqual([]);
        rawResult?.root.walkRules((rule) => {
            const parent = rule.parent;
            const inMedia = parent !== undefined && parent.type === 'atrule' && 'params' in parent ? parent.params : null;

            if (rule.selectors.includes(`${selector}${style.scoped === true ? SCOPE : ''}`) && inMedia === media) {
                rule.walkDecls((decl) => {
                    found[decl.prop] = decl.value;
                });
            }
        });
    }

    return found;
}

describe('CSS scoped de los componentes (BUG-033)', () => {
    it.each([
        ['resources/js/pages/Restaurants/Show.vue', []],
        ['resources/js/components/DishPicker.vue', []],
        ['resources/js/components/DishPhotoViewer.vue', []],
        ['resources/js/components/DishPhoto.vue', []],
        ['resources/js/components/OrderCart.vue', []],
        ['resources/js/components/SavedOnDevice.vue', []],
        ['resources/js/components/RestaurantHours.vue', []],
        ['resources/js/components/StaleNotice.vue', []],
        // El margen de abajo mientras está la barra del pedido es de la página entera: va en <html> a propósito.
        ['resources/js/components/OrderBar.vue', ['html.has-order-bar']],
    ])('%s: cada regla apunta a un elemento del componente', (file, global) => {
        expect(compiledSelectors(file).filter((selector) => !selector.includes(SCOPE))).toEqual(global);
    });

    it.each([
        ['resources/js/components/DishPicker.vue', '.dish-picker-check'],
        ['resources/js/components/OrderCart.vue', '.order-cart-check'],
        ['resources/js/components/SavedOnDevice.vue', '.saved-check'],
    ])('%s: en el tema oscuro, el color de las casillas es el de las casillas, no el de la página', (file, check) => {
        expect(compiledSelectors(file)).toContain(`[data-theme='dark'] ${check}${SCOPE}`);
    });

    it('desde 1024 px la miniatura del plato mide 96 px, y antes 64 (#126)', () => {
        const file = 'resources/js/components/DishPhoto.vue';

        expect(declarations(file, '.dish-photo-thumb')).toMatchObject({ width: '4rem', height: '4rem' });
        expect(declarations(file, '.dish-photo-thumb', '(min-width: 1024px)')).toMatchObject({ width: '6rem', height: '6rem' });
    });

    it('la foto grande del selector va de borde a borde, en 4:3 y con un tope de 40dvh: no alarga el diálogo ni tapa las opciones (#126, #141)', () => {
        expect(declarations('resources/js/components/DishPhoto.vue', '.dish-photo-large')).toMatchObject({ width: '100%', 'aspect-ratio': '4 / 3', 'max-height': '40dvh' });
        expect(declarations('resources/js/components/DishPicker.vue', '.dish-picker-zoom')).toMatchObject({ width: 'calc(100% + 2rem)', 'margin-inline': '-1rem' });
    });

    it('el pie del selector deja el espacio del indicador de inicio del iPhone (BUG-001)', () => {
        expect(declarations('resources/js/components/DishPicker.vue', '.dish-picker-footer')).toMatchObject({
            padding: '0.75rem 1rem calc(0.75rem + env(safe-area-inset-bottom, 0px))',
        });
    });

    it('las secciones de la ficha saltan por debajo de la barra fija y en computador, sin barra, a 1 rem (EVA-001)', () => {
        const show = 'resources/js/pages/Restaurants/Show.vue';
        const bar = 'calc(env(safe-area-inset-top, 0px) + 4rem)';

        expect(declarations(show, '.ficha')).toMatchObject({ '--ficha-tabs-offset': bar });
        expect(declarations(show, '.ficha-section')).toMatchObject({ 'scroll-margin-top': 'var(--ficha-tabs-offset)' });
        expect(declarations(show, '.ficha-section', '(min-width: 64rem)')).toMatchObject({ 'scroll-margin-top': '1rem' });
        expect(declarations('resources/js/components/RestaurantMenu.vue', '.menu-section')).toMatchObject({
            'scroll-margin-top': `var(--ficha-tabs-offset, ${bar})`,
        });
    });

    it('las pestañas de la ficha se quedan debajo de la cabecera chica del celular, no encima de ella (#141)', () => {
        const top = declarations('resources/js/pages/Restaurants/Show.vue', '.ficha-tabs').top ?? '';

        expect(declarations('resources/js/pages/Restaurants/Show.vue', '.ficha-tabs').position).toBe('sticky');
        expect(top).toContain('env(safe-area-inset-top, 0px)');
        expect(top).toContain('var(--veni-touch-min)');
        // La cabecera chica mide eso: el margen del sistema, su enlace de 44 px y el borde.
        expect(declarations('resources/js/components/CompactHeader.vue', '.compact-back')).toMatchObject({ 'min-height': 'var(--veni-touch-min)' });
    });

    it('el título de la portada se corta en dos renglones: el degradado oscuro solo cubre hasta ahí (#141)', () => {
        expect(declarations('resources/js/pages/Restaurants/Show.vue', '.ficha-cover-title')).toMatchObject({ '-webkit-line-clamp': '2', 'line-clamp': '2', overflow: 'hidden' });
    });

    it('en una línea, los chips conservan su ancho, la fila se recorta desvaneciéndose y el «+n» va afuera de ella (#141)', () => {
        const file = 'resources/js/components/IngredientChips.vue';

        expect(declarations(file, '.ingredient-chips-list')).toMatchObject({ display: 'contents' });
        expect(declarations(file, '.ingredient-chips-line .ingredient-chips-list')).toMatchObject({ display: 'flex', overflow: 'hidden', 'min-width': '0', 'padding-right': '1rem' });
        expect(declarations(file, '.ingredient-chips-line .ingredient-chips-list')['mask-image']).toContain('calc(100% - 1rem)');
        expect(declarations(file, '.ingredient-chips-line .ingredient-chip')).toMatchObject({ 'flex-shrink': '0' });
    });

    it('en el pedido, el recuadro de foco sale solo con el teclado (#142)', () => {
        const selectors = compiledSelectors('resources/js/components/OrderCart.vue');

        // Lo único que toca el foco en el carrito es quitar el recuadro cuando no es de teclado; ninguna regla lo dibuja con :focus a secas.
        expect(selectors.filter((selector) => selector.includes(':focus')).every((selector) => selector.includes(':not(:focus-visible)'))).toBe(true);
        expect(selectors.some((selector) => selector.startsWith('.order-cart') && selector.includes(':focus') && selector.includes(':not(:focus-visible)'))).toBe(true);
    });

    it('la guía: los chips quedan bajo la cabecera chica, las tarjetas van en 1, 2 y 3 columnas y la foto es 4:3 (#143)', () => {
        const file = 'resources/js/pages/DishGuide.vue';

        expect(declarations(file, '.guide-chips')).toMatchObject({ position: 'sticky', 'overflow-x': 'auto' });
        expect(declarations(file, '.guide-chips').top).toContain('var(--veni-touch-min)');
        expect(declarations(file, '.guide-cards')).toMatchObject({ display: 'grid' });
        expect(declarations(file, '.guide-cards', '(min-width: 40rem)')).toMatchObject({ 'grid-template-columns': 'repeat(2, minmax(0, 1fr))' });
        expect(declarations(file, '.guide-cards', '(min-width: 64rem)')).toMatchObject({ 'grid-template-columns': 'repeat(3, minmax(0, 1fr))' });
        expect(declarations(file, '.guide-photo')).toMatchObject({ 'aspect-ratio': '4 / 3', 'object-fit': 'cover' });
        // La portada es siempre oscura: su texto va en blanco.
        expect(declarations(file, '.guide-hero')).toMatchObject({ color: 'var(--color-veni-blanco)' });
    });

    it('el aviso de la copia guardada baja bajo la fila de controles del mapa por una variable con respaldo, y en el tema oscuro su borde se distingue del mapa (#144)', () => {
        const file = 'resources/js/components/StaleNotice.vue';
        const notice = declarations(file, '.stale-notice');

        expect(notice['--map-top-controls-offset']).toBeUndefined();
        expect(notice.top).toBe('var(--map-top-controls-offset, calc(env(safe-area-inset-top, 0px) + 4.25rem))');
        // Sin el truco de :global() (BUG-033), el borde oscuro apunta al aviso.
        expect(compiledSelectors(file)).toContain(`[data-theme='dark'] .stale-notice${SCOPE}`);
        expect(declarations(file, `[data-theme='dark'] .stale-notice`)['border-color']).toBe('color-mix(in srgb, var(--veni-lila) 40%, var(--veni-ciruela))');
    });

    it('la bienvenida compacta solo toca el panel flotante al costado: ni el de abajo, ni la barra lateral, ni sin mapa', () => {
        const side = '(width >= 48rem), (width >= 30rem) and (height < 32rem)';

        for (const file of ['resources/js/components/SettingsMenu.vue', 'resources/js/components/GuideTeaser.vue']) {
            const { descriptor } = parse(readFileSync(file, 'utf8'), { filename: file });
            const compact: { selector: string; media: string }[] = [];

            for (const style of descriptor.styles) {
                const { rawResult } = compileStyle({ source: style.content, filename: file, id: ID, scoped: style.scoped === true });
                rawResult?.root.walkRules((rule) => {
                    const media = rule.parent?.type === 'atrule' && 'params' in rule.parent ? rule.parent.params : '';

                    // Lo de este bloque: lo que va en la media de `side:` o apunta al panel flotante.
                    if (media === side || rule.selector.includes('[data-sheet')) {
                        compact.push(...rule.selectors.map((selector) => ({ selector, media })));
                    }
                });
            }

            expect(compact.length).toBeGreaterThan(0);
            expect(compact.filter(({ selector, media }) => media !== side || !selector.startsWith('[data-sheet] '))).toEqual([]);
        }
    });

    it('en computador la barra del pedido va sobre la columna del menú: la columna de la derecha no se acorta por ella (EVA-037)', () => {
        expect(compiledSelectors('resources/js/pages/Restaurants/Show.vue').filter((selector) => selector.includes('has-order-bar'))).toEqual([]);
    });
});
