export interface Node {
    x: number;
    z: number;
    g: number; 
    h: number; 
    f: number; 
    parent: Node | null;
}

export class Pathfinding {
    private static getDistance(nodeA: Node, nodeB: Node): number {
        return Math.abs(nodeA.x - nodeB.x) + Math.abs(nodeA.z - nodeB.z);
    }

    public static findPath(
        startX: number, startZ: number,
        endX: number, endZ: number,
        blockedTiles: Map<string, any>
    ): { x: number; z: number }[] | null {

        const startNode: Node = { x: startX, z: startZ, g: 0, h: 0, f: 0, parent: null };
        const endNode: Node = { x: endX, z: endZ, g: 0, h: 0, f: 0, parent: null };

        const openSet: Node[] = [startNode];
        const closedSetKeys: Set<string> = new Set();

        while (openSet.length > 0) {
            let currentNode = openSet[0];
            let currentIndex = 0;

            for (let i = 1; i < openSet.length; i++) {
                if (openSet[i].f < currentNode.f) {
                    currentNode = openSet[i];
                    currentIndex = i;
                }
            }

            openSet.splice(currentIndex, 1);
            closedSetKeys.add(`${currentNode.x},${currentNode.z}`);

            if (currentNode.x === endNode.x && currentNode.z === endNode.z) {
                const path: { x: number; z: number }[] = [];
                let curr: Node | null = currentNode;
                while (curr !== null) {
                    path.push({ x: curr.x, z: curr.z });
                    curr = curr.parent;
                }
                return path.reverse(); 
            }

            const neighbors = [
                { x: currentNode.x + 1, z: currentNode.z },
                { x: currentNode.x - 1, z: currentNode.z },
                { x: currentNode.x, z: currentNode.z + 1 },
                { x: currentNode.x, z: currentNode.z - 1 },
            ];

            for (const neighbor of neighbors) {
                const neighborKey = `${neighbor.x},${neighbor.z}`;

                if (Math.abs(neighbor.x) > 15 || Math.abs(neighbor.z) > 15) continue;

                if (blockedTiles.has(neighborKey)) continue;

                if (closedSetKeys.has(neighborKey)) continue;

                const gScore = currentNode.g + 1; 

                let existingNode = openSet.find(n => n.x === neighbor.x && n.z === neighbor.z);

                if (!existingNode) {
                    const hScore = this.getDistance(neighbor as Node, endNode);
                    const newNode: Node = {
                        x: neighbor.x,
                        z: neighbor.z,
                        g: gScore,
                        h: hScore,
                        f: gScore + hScore,
                        parent: currentNode
                    };
                    openSet.push(newNode);
                } else if (gScore < existingNode.g) {
                    existingNode.g = gScore;
                    existingNode.f = gScore + existingNode.h;
                    existingNode.parent = currentNode;
                }
            }
        }

        return null; 
    }
}