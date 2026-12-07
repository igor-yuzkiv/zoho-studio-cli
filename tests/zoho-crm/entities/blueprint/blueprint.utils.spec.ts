import { describe, expect, test } from 'bun:test'

import { sortBlueprintParts } from '@zoho-studio/zoho-crm/blueprint'

describe('sortBlueprintParts', () => {
    test('orders states, transitions, connections and chart parts by id, and inputs by sequence', () => {
        const sorted = sortBlueprintParts({
            id: '1',
            name: 'Sales',
            states: [{ id: 's2' }, { id: 's1' }],
            connections: [{ id: 'c2' }, { id: 'c1' }],
            chart_data: {
                canvas_size: { width: 10 },
                nodes: [{ state: { id: 's2' } }, { state: { id: 's1' } }],
                connections: [{ id: 'c2' }, { id: 'c1' }],
            },
            transitions: [
                { id: 't2' },
                { id: 't1', during_inputs: [{ id: 'i9', sequence: 2 }, { id: 'i1', sequence: 1 }] },
            ],
        })

        expect(sorted).toEqual({
            id: '1',
            name: 'Sales',
            states: [{ id: 's1' }, { id: 's2' }],
            connections: [{ id: 'c1' }, { id: 'c2' }],
            chart_data: {
                canvas_size: { width: 10 },
                nodes: [{ state: { id: 's1' } }, { state: { id: 's2' } }],
                connections: [{ id: 'c1' }, { id: 'c2' }],
            },
            transitions: [
                { id: 't1', during_inputs: [{ id: 'i1', sequence: 1 }, { id: 'i9', sequence: 2 }] },
                { id: 't2' },
            ],
        })
    })

    test('leaves a blueprint without those parts as it is', () => {
        expect(sortBlueprintParts({ id: '1', name: 'Bare', chart_data: null })).toEqual({ id: '1', name: 'Bare', chart_data: null })
    })
})
