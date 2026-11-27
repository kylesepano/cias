import { useMemo } from 'react'
import { CanvasTexture, SRGBColorSpace } from 'three'
import { itemScale } from '../data/officeDesign.js'
import { Block, Round, objectEvents } from './geometry.jsx'
import { Chair, Desk, Plant } from './Furniture.jsx'

function FloorLabel({ label, x, z, width = 3.1, color = '#527267' }) {
  const map = useMemo(() => {
    const canvas = document.createElement('canvas')
    canvas.width = 640
    canvas.height = 96
    const context = canvas.getContext('2d')
    context.fillStyle = color
    context.textAlign = 'center'
    context.textBaseline = 'middle'
    context.font = '700 48px system-ui'
    context.letterSpacing = '5px'
    context.fillText(label, 320, 52)
    const texture = new CanvasTexture(canvas)
    texture.colorSpace = SRGBColorSpace
    return texture
  }, [label, color])
  return <mesh position={[x, .026, z]} rotation={[-Math.PI / 2, 0, 0]}>
    <planeGeometry args={[width, width * .15]} />
    <meshBasicMaterial map={map} transparent depthWrite={false} />
  </mesh>
}

function Floor({ layout }) {
  const { office, palette } = layout
  const half = office.width / 2
  const front = office.depth / 2
  const executiveWidth = half + office.divider
  const executiveX = -half + executiveWidth / 2
  return <group>
    <Block at={[0, -.66, 0]} size={[office.width + .4, .45, office.depth + .4]} color="#8eafa0" />
    <Block at={[0, -.31, 0]} size={[office.width + .3, .3, office.depth + .3]} color="#edf1db" />
    <Block at={[0, -.115, 0]} size={[office.width, .23, office.depth]} color={palette.floor} />
    <Block at={[executiveX, .003, 0]} size={[executiveWidth - .12, .015, office.depth - .12]} color="#e6d5b7" shadow={false} />
    {Array.from({ length: Math.floor(office.depth / .78) }, (_, i) => <Block key={i}
      at={[executiveX, .014, office.back + .35 + i * .78]} size={[executiveWidth - .15, .004, .012]} color="#cbb994" shadow={false} />)}
    <Block at={[office.entrance, -.17, office.back - .72]} size={[office.doorWidth + .6, .27, 1.62]} color="#9bb6a9" />
    <Block at={[office.entrance, .005, office.back - .65]} size={[office.doorWidth - .38, .09, 1.02]} color="#607d75" />
    {[-.31, -.15, .01, .17, .33].map(z => <Block key={z} at={[office.entrance, .055, office.back - .65 + z]}
      size={[office.doorWidth - .69, .012, .025]} color="#7f9b8f" shadow={false} />)}
    <Block at={[0, -.04, front - .01]} size={[office.width, .15, .12]} color="#a1b7a6" />
    <Block at={[half - .05, -.04, 0]} size={[.14, .15, office.depth]} color="#a1b7a6" />
    <FloorLabel label="EXECUTIVE OFFICE" x={executiveX} z={front - 1.12} width={4.9} color="#785d4a" />
  </group>
}

function Glass({ width, height = 1.45, color = '#b5d8ce' }) {
  const frame = '#648581'
  const panes = Math.ceil(width / 1.75)
  return <group>
    <mesh position={[0, height / 2, 0]}>
      <planeGeometry args={[width, height]} />
      <meshStandardMaterial color={color} transparent opacity={.71} side={2} depthWrite={false} />
    </mesh>
    {[.01, height].map(y => <Block key={y} at={[0, y, .026]} size={[width, .07, .13]} color={frame} />)}
    {Array.from({ length: panes + 1 }, (_, i) => <Block key={i} at={[-width / 2 + width / panes * i, height / 2, .026]} size={[.065, height, .11]} color={frame} />)}
  </group>
}

function WindowWall({ x, z, width, rotation = 0, select, color }) {
  return <group position={[x, 0, z]} rotation={[0, rotation, 0]}>
    <Block at={[0, .46, 0]} size={[width, .92, .22]} color={color} />
    <Block at={[0, .095, .11]} size={[width, .19, .06]} color="#829e91" />
    <group position={[0, .95, 0]} {...objectEvents(select, 'windows', 'Office windows', 'Glazed exterior wall') }>
      <Glass width={width} height={1.48} />
    </group>
    <Block at={[0, 2.51, 0]} size={[width, .18, .22]} color={color} />
  </group>
}

function Door({ select, door, palette }) {
  const { x, z, width, height, depth, style, color = palette.door } = door
  const leaf = Math.min(1.03, width * .48)
  return <group position={[x, 0, z]} scale={[1, height / 2.6, depth / .22]}
    {...objectEvents(select, 'entry', 'Main entrance', 'Employees enter and leave through this doorway')}>
    {[-1, 1].map(side => <Block key={side} at={[side * width / 2, 1.29, 0]} size={[.115, 2.6, .22]} color={color} />)}
    <Block at={[0, 2.52, 0]} size={[width, .17, .23]} color={color} />
    <group position={[-width / 2 + .075, 0, .055]} rotation={[0, .9, 0]}>
      <Block at={[leaf / 2, 1.19, 0]} size={[leaf, 2.36, .10]} color={color} />
      {style === 'glass' && <Block at={[leaf / 2, 1.41, .061]} size={[leaf - .17, 1.59, .022]} color="#c4e1d4" />}
      <Block at={[leaf * .83, 1.12, .095]} size={[.19, .061, .088]} color="#3d5b55" />
    </group>
  </group>
}

function Partition({ wall, select, palette }) {
  const { id, name, x, z, angle, width, height, depth, gap, style, color = palette.wall } = wall
  const length = gap ? (width - gap) / 2 : width
  const offsets = gap ? [-(gap + length) / 2, (gap + length) / 2] : [0]
  const base = style === 'solid' ? height : height * .39
  return <group position={[x, 0, z]} rotation={[0, angle * Math.PI / 180, 0]}
    {...objectEvents(select, id, name, gap ? 'Partition with an open doorway' : 'Interior partition')}>
    {offsets.map(offset => <group key={offset} position={[offset, 0, 0]}>
      <Block at={[0, base / 2, 0]} size={[length, base, depth]} color={color} />
      {style === 'glass' && <group position={[0, base, 0]}><Glass width={length} height={height - base} color={color} /></group>}
    </group>)}
    {gap > 0 && <>
      {[-1, 1].map(side => <Block key={side} at={[side * gap / 2, height / 2, 0]} size={[.085, height, depth]} color={palette.door} />)}
      <Block at={[0, height, 0]} size={[gap, .075, depth]} color={palette.door} />
    </>}
  </group>
}

function Partitions({ select, layout }) {
  return <>
    {layout.exteriorWalls.map((wall, i) => <WindowWall key={i} x={wall.x} z={wall.z} width={i === 2 ? wall.depth : wall.width}
      rotation={i === 2 ? Math.PI / 2 : 0} select={select} color={layout.palette.wall} />)}
    <Door select={select} door={layout.door} palette={layout.palette} />
    {layout.items.filter(item => item.type === 'wall').map(wall => <Partition key={wall.id} {...{ wall, select, palette: layout.palette }} />)}
  </>
}

function itemPose(item, y = 0) {
  return { position: [item.x, y, item.z], rotation: [0, item.angle * Math.PI / 180, 0], scale: itemScale(item) }
}

function PrinterStation({ select, layout }) {
  const printer = layout.byId.get('printer')
  return (
    <group {...itemPose(printer)} {...objectEvents(select, 'printer', 'Printer station', 'Shared printer with an exclusive reservation')}>
      <Block at={[0, .44, 0]} size={[1.45, .89, 1.64]} color="#a7a487" />
      <Block at={[0, .91, 0]} size={[1.49, .10, 1.71]} color="#e2c29e" />
      <Block at={[0, 1.22, -.03]} size={[1.05, .56, 1.18]} color={printer.color ?? "#dce4dc"} />
      <Block at={[-.535, 1.24, -.1]} size={[.038, .135, .72]} color="#4c6563" />
      <Block at={[-.57, 1.207, -.10]} size={[.28, .025, .55]} color="#f6f3e5" />
      <Block at={[-.24, 1.52, .25]} size={[.29, .028, .34]} color="#769692" />
    </group>
  )
}

function Decoration({ item, select, palette }) {
  const { id, name, width, depth, type, variant, scale, color, height = 1.7 } = item
  const tableHeight = item.height ?? .62
  return <group {...itemPose(item)} {...objectEvents(select, id, name, 'Office decoration')}>
    {type === 'plant' && <Plant at={[0, 0, 0]} size={scale} variant={variant} potColor={color} />}
    {type === 'rug' && <Block at={[0, .035, 0]} size={[width, .023, depth]} color={color ?? palette.fabric} shadow={false} />}
    {type === 'table' && <>
      <Block at={[0, tableHeight - .045, 0]} size={[width, .09, depth]} color={color ?? palette.wood} />
      {[-1, 1].map(side => <Block key={side} at={[side * width * .36, (tableHeight - .09) / 2, 0]}
        size={[.09, tableHeight - .09, depth * .76]} color={palette.wall} />)}
    </>}
    {type === 'cabinet' && <>
      <Block at={[0, height / 2 + .04, 0]} size={[width, height - .08, depth]} color={color ?? palette.wood} />
      <Block at={[0, .055, 0]} size={[width - .08, .11, depth - .07]} color={palette.wall} />
      {[-1, 1].map(side => <group key={side} position={[side * width / 4, height / 2 + .03, depth / 2 - .025]}>
        <Block size={[width / 2 - .045, height - .19, .05]} color={color ?? palette.wood} />
        <Block at={[-side * width * .16, 0, .047]} size={[.045, Math.min(.21, height * .18), .05]} color="#52675e" />
      </group>)}
      <Block at={[0, height - .045, 0]} size={[width, .09, depth]} color={color ?? palette.wood} />
    </>}
    {type === 'storage' && <>
      <Block at={[0, .018, 0]} size={[width, .032, depth]} color={color ?? palette.fabric} shadow={false} />
      <group position={[0, .01, 0]} scale={.86}>
        {[0, 1, 2].map(i => <Chair key={i} at={[0, i * .105, i * .037]} color={color ?? '#64867d'} rotation={Math.PI} />)}
      </group>
    </>}
    {type === 'paper-box' && <>
      <Block at={[0, .162, 0]} size={[width, .29, depth]} color={color ?? '#b98a60'} />
      <Block at={[0, .316, 0]} size={[width, .021, depth]} color="#e1c09a" />
      <Block at={[0, .216, depth / 2 + .003]} size={[.18, .071, .006]} color="#e9e1c8" />
    </>}
    {type === 'mop' && <>
      <Round at={[.015, .58, 0]} size={[.048, 1.05, .048]} color={color ?? '#927152'} rotation={[0, 0, -.055]} />
      <Block at={[0, .075, 0]} size={[width, .11, depth]} color="#bca16a" />
    </>}
    {type === 'water-storage' && <>
      <Round at={[0, .17, 0]} size={[.28, .34, .28]} color={color ?? '#75a9ca'} />
      <Round at={[0, .36, 0]} size={[.26, .09, .26]} color={color ?? '#8dbbd4'} shape="cone" />
      <Round at={[0, .435, 0]} size={[.105, .072, .105]} color="#435f89" />
      {[.09, .18, .27].map(y => <Round key={y} at={[0, y, 0]} size={[.284, .015, .284]} color="#90bcd4" />)}
    </>}
    {type === 'dispenser' && <>
      <Block at={[0, .49, 0]} size={[width, .98, depth]} color={color ?? '#e6eee9'} />
      <Block at={[0, .66, depth / 2]} size={[.43, .34, .016]} color="#607a7a" />
      <Block at={[0, .487, depth / 2 + .024]} size={[.43, .035, .084]} color="#91a8a2" />
      {[-1, 1].map(side => <Block key={side} at={[side * .103, .745, depth / 2 + .026]}
        size={[.068, .076, .061]} color={side === 1 ? '#5789ad' : '#bc7666'} />)}
      <Round at={[0, .51, .287]} size={[.09, .076, .09]} color="#f7f4e7" />
      <Round at={[0, 1.025, 0]} size={[.24, .105, .24]} color="#63849a" />
      <Round at={[0, 1.17, 0]} shape="cone" size={[.42, .24, .42]} color="#8dbbd2" rotation={[0, 0, Math.PI]} />
      <Round at={[0, 1.34, 0]} size={[.416, .27, .416]} color="#a4c8dd" />
      <Round at={[0, 1.49, 0]} size={[.33, .055, .33]} color="#b3d4e4" />
    </>}
  </group>
}

export function Environment({ select, layout, activeItem }) {
  const { items, workstations, palette } = layout
  const [selectionWidth, , selectionDepth] = itemScale(activeItem ?? undefined)
  return <>
    <Floor layout={layout} />
    <Partitions {...{ select, layout }} />
    <PrinterStation {...{ select, layout }} />
    {workstations.map((desk, index) => <Desk key={desk.id} {...{ desk, index, select, palette }} />)}
    {items.filter(item => ['plant', 'rug', 'table', 'cabinet', 'dispenser', 'storage', 'water-storage', 'paper-box', 'mop'].includes(item.type)).map(item =>
      <Decoration key={item.id} {...{ item, select, palette }} />)}
    {activeItem && <mesh position={[activeItem.x, .057, activeItem.z]} rotation={[-Math.PI / 2, 0, activeItem.angle * Math.PI / 180]} raycast={() => null}>
      <planeGeometry args={[activeItem.width * selectionWidth + .23, activeItem.depth * selectionDepth + .23]} />
      <meshBasicMaterial color="#1c875b" opacity={.38} transparent depthWrite={false} />
    </mesh>}
  </>
}
