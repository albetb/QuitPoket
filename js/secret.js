// The secret card of a set: another version of its most important card (cards.js VERSIONS), found only in a pack, that no
// screen speaks of before you have it. What is here takes the place of the card's own data; the rest (statistics,
// family, rarity) stays the card's. Its texts are in the locales, 'secret.<card's number>.<field>', not with the others in
// data/sostanze*.json, that list the 111 substances of the FDA.
//
// Set 1: (R)-nicotine, the mirror image of the nicotine of tobacco, (S). Same atoms, same bonds: only the way they point
// from one carbon, the one that joins the two rings, tells them apart. The drawing is the common nicotine's, turned over
// (tests/molecule.test.js), with plain bonds as every other card: a flat drawing does not say which form it is, the name does.
// Sources of the texts: PubChem 157672 and 89594; the share in leaf (under 1%) and in smoke (2-3%): Clayton et al. 2010
// (doi 10.1002/chir.20760), Moldoveanu 2022 (doi 10.1002/chir.23421) and the reviews that quote them.
export const SECRETS = {
  80: {
    cas: '25162-00-9',
    mol: {
      cid: 157672,
      a: [['N', 3.675, -1.318], ['N', 2, 1.769], ['C', 2.866, -0.731], ['C', 2.057, -1.318], ['C', 2.366, -2.269], ['C', 3.366, -2.269],
        ['C', 2.866, 0.269], ['C', 4.626, -1.009], ['C', 3.732, 0.769], ['C', 2, 0.769], ['C', 3.732, 1.769], ['C', 2.866, 2.269]],
      b: [[0, 2, 1], [0, 5, 1], [0, 7, 1], [1, 9, 1], [1, 11, 2], [2, 3, 1], [2, 6, 1], [3, 4, 1], [4, 5, 1], [6, 8, 1], [6, 9, 2], [8, 10, 2], [10, 11, 1]],
    },
    sources: [
      { id: 'pubchem', url: 'https://pubchem.ncbi.nlm.nih.gov/compound/157672' },
      { id: 'mirror', url: 'https://doi.org/10.1002/chir.23421' },
      { id: 'fda', url: 'https://www.fda.gov/tobacco-products/tobacco-products-ingredients-components/harmful-and-potentially-harmful-constituents-hphcs' },
    ],
  },
};
/** The fields of a secret card with a text of its own. */
export const SECRET_TEXTS = ['name', 'full', 'desc', 'where', 'note'];
