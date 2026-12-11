import type { ClientSurface } from 'claude-code'

export type MenuItem = { id: string; label: string }
type State = { hovered: number }

export default function Menu({ items }: { items: MenuItem[] }, surface: ClientSurface<State>) {
  const { Box, Text } = surface.elements
  const hovered = surface.state?.hovered ?? -1

  if (surface.state === undefined) surface.setState({ hovered: -1 })
  // Set on each render, so a click reads the items drawn now.
  surface.onPointer(event => {
    const row = event.type === 'leave' ? -1 : event.y
    if (event.type === 'down') {
      const item = items[row]
      if (item !== undefined) surface.post({ pick: item.id })
    } else if (row !== surface.state?.hovered) {
      surface.setState({ hovered: row })
    }
  })

  return (
    <Box flexDirection="column" width="100%" height="100%" backgroundColor="#2a2440">
      {items.map((item, row) => (
        <Box
          width="100%"
          height={1}
          paddingLeft={1}
          backgroundColor={row === hovered ? '#6d4fc2' : '#2a2440'}
        >
          <Text color="#efeaff">{item.label}</Text>
        </Box>
      ))}
    </Box>
  )
}
