// Animate only the light. The glass and its touch target stay the same size.
export function wishGlow(halo, radius, dim, time, slot, hover, reduced) {
 halo.visible = !dim
 if (dim) return 0
 // Offset neighbours so a full tree never flashes in unison.
 const wave = reduced ? 0 : Math.sin(time * (2 * Math.PI / 3.6) + slot * 2.4)
 const width = radius * 4.8 * (1 + wave * .08)
 halo.scale.set(width, width, 1)
 halo.material.opacity = hover ? 1 : reduced ? .95 : .84 + wave * .16
 return wave
}
