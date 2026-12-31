export const VERSION='body-selection-001';
export function identity(g){return g?g.artifactId?{kind:'artifact',id:g.artifactId}:{kind:'founder',id:g.name}:{kind:'classic'}}
export function resolveBody(choices,ref){if(!ref||ref.kind==='classic')return -1;return choices.findIndex(g=>{const k=identity(g);return k.kind===ref.kind&&k.id===ref.id})}
