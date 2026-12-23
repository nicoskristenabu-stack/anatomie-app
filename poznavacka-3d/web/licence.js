// Autoři a licence 3D modelu. Licence CC BY-SA 4.0 vyžaduje, aby byli uvedení všude, kde se model ukazuje. Podrobně v LICENCE.md.
const odkaz = (text, href) => Object.assign(document.createElement('a'), { textContent: text, href, target: '_blank', rel: 'noopener' });
const odstavec = (...casti) => { const p = document.createElement('p'); p.append(...casti); return p; };
export const autoriModelu = () => [
  odstavec('Vychází z modelu ', odkaz('Écorché', 'https://github.com/Charleeh/ecorche'), ' (CC BY-SA 4.0), který spojuje ', odkaz('BodyParts3D', 'https://dbarchive.biosciencedbc.jp/en/bodyparts3d/lic.html'), ', © The Database Center for Life Science, CC BY 4.0, a ', odkaz('Z-Anatomy', 'https://github.com/Z-Anatomy/The-blend'), ', Gauthier Kervyn, CC BY-SA 4.0.'),
  odstavec('Úpravy: výběr částí, doplnění jazylky, bránice a dalších svalů z BodyParts3D, zjednodušení sítí a přejmenování. Upravený model je dál pod licencí ', odkaz('CC BY-SA 4.0', 'https://creativecommons.org/licenses/by-sa/4.0/deed.cs'), '.')
];
