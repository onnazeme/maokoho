import rooms from "../content/residenceRooms.json";

type Coordinates = { x: number; y: number };

export const residenceRooms = rooms;

export function residenceRoom(locationId: string) {
  return rooms.find(room => room.roomId === locationId);
}

export function residenceHomeId(locationId: string) {
  return residenceRoom(locationId)?.homeId ?? locationId;
}

export function residenceLocationAt(locationId: string, position: Coordinates) {
  const homeId = residenceHomeId(locationId);
  return rooms.find(room => room.homeId === homeId && position.x >= 0 && position.x < room.width
    && room.cells.includes(position.x + position.y * room.width))?.roomId ?? homeId;
}

export function residenceDoorArrival(originId: string, destinationId: string) {
  const room = residenceRoom(destinationId);
  if (room && room.homeId === originId) return room.inside;
  const departedRoom = residenceRoom(originId);
  if (departedRoom?.homeId === destinationId) return departedRoom.outside;
}
