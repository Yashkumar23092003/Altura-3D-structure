import { BufferAttribute, BufferGeometry, Vector3 } from 'three'

/**
 * Re-maps a mesh's UVs by projecting each triangle onto its dominant plane, so a
 * tiling texture keeps a constant real-world size on any building.
 *   - walls (near-vertical triangles) -> group 0, uv = (distance along wall / wallW, height / wallH)
 *   - tops  (near-horizontal)         -> group 1, uv = (x / topScale, z / topScale)
 * The result is non-indexed with flat normals, ready for a [wallMat, topMat] array.
 */
export function boxProjectUV(mesh, wallW, wallH, topScale) {
  const src = mesh.geometry.index ? mesh.geometry.toNonIndexed() : mesh.geometry.clone()
  mesh.updateWorldMatrix(true, false)
  const pos = src.attributes.position

  const tri = [new Vector3(), new Vector3(), new Vector3()]
  const edge = new Vector3()
  const normal = new Vector3()
  const walls = []
  const tops = []

  for (let i = 0; i < pos.count; i += 3) {
    tri.forEach((p, k) => p.fromBufferAttribute(pos, i + k).applyMatrix4(mesh.matrixWorld))
    normal.subVectors(tri[1], tri[0]).cross(edge.subVectors(tri[2], tri[0])).normalize()

    const isTop = Math.abs(normal.y) > 0.7
    const horiz = Math.hypot(normal.x, normal.z) || 1
    const bucket = isTop ? tops : walls
    tri.forEach((p, k) => {
      const u = isTop ? p.x / topScale : (p.x * normal.z - p.z * normal.x) / horiz / wallW
      const v = isTop ? p.z / topScale : p.y / wallH
      bucket.push([i + k, u, v])
    })
  }

  const all = walls.concat(tops)
  const positions = new Float32Array(all.length * 3)
  const uvs = new Float32Array(all.length * 2)
  all.forEach(([srcIdx, u, v], n) => {
    positions.set([pos.getX(srcIdx), pos.getY(srcIdx), pos.getZ(srcIdx)], n * 3)
    uvs.set([u, v], n * 2)
  })

  const geo = new BufferGeometry()
  geo.setAttribute('position', new BufferAttribute(positions, 3))
  geo.setAttribute('uv', new BufferAttribute(uvs, 2))
  geo.computeVertexNormals()
  geo.addGroup(0, walls.length, 0)
  geo.addGroup(walls.length, tops.length, 1)
  return geo
}
