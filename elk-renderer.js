import { getBestTextColor } from './utils.js';
export async function renderElkGraph(elk, graph, container) {
    const elkGraph = convertToElkGraph(graph);
    const layoutedGraph = await elk.layout(elkGraph);
    const svg = createSvgFromElkGraph(layoutedGraph);
    container.innerHTML = '';
    container.appendChild(svg);
}
function calculateNodeDimensions(label) {
    const padding = 20;
    const lineHeight = 18;
    const charWidth = 8;
    const lines = label.split('\n');
    const width = Math.max(...lines.map((line) => line.length * charWidth)) + padding;
    const height = lines.length * lineHeight + padding;
    return {
        width: Math.max(width, 100),
        height: Math.max(height, 40)
    };
}
function convertToElkGraph(graph) {
    return {
        id: 'root',
        layoutOptions: {
            'elk.algorithm': 'layered',
            'elk.direction': 'RIGHT',
            'elk.spacing.nodeNode': '50',
            'elk.layered.spacing.nodeNodeBetweenLayers': '150',
            'elk.edgeRouting': 'ORTHOGONAL',
            'elk.layered.nodePlacement.favorStraightEdges': 'true',
            'elk.layered.considerModelOrder.strategy': 'NODES_AND_EDGES',
            'elk.layered.crossingMinimization.semiInteractive': 'true',
            'elk.layered.crossingMinimization.strategy': 'LAYER_SWEEP',
            'elk.spacing.edgeEdge': '20',
            'elk.spacing.edgeNode': '30',
            'elk.layered.unnecessaryBendpoints': 'true',
            'elk.layered.spacing.edgeNodeBetweenLayers': '30',
            'elk.padding': '[100, 100, 100, 100]'
        },
        children: graph.nodes.map((node) => {
            const dimensions = calculateNodeDimensions(node.label);
            return {
                id: node.id,
                width: dimensions.width,
                height: dimensions.height,
                data: {
                    label: node.label,
                    color: node.color
                }
            };
        }),
        edges: graph.links.map((link) => ({
            id: link.id,
            sources: [link.source],
            targets: [link.target],
            data: {
                item: link.data.item,
                amount: link.data.amount
            }
        }))
    };
}
function createSvgFromElkGraph(layoutedGraph) {
    const svgNS = 'http://www.w3.org/2000/svg';
    const svg = document.createElementNS(svgNS, 'svg');
    let minX = Infinity, minY = Infinity, maxX = -Infinity, maxY = -Infinity;
    layoutedGraph.children.forEach((node) => {
        minX = Math.min(minX, node.x ?? 0);
        minY = Math.min(minY, node.y ?? 0);
        maxX = Math.max(maxX, (node.x ?? 0) + (node.width ?? 0));
        maxY = Math.max(maxY, (node.y ?? 0) + (node.height ?? 0));
    });
    minX -= 50;
    minY -= 50;
    maxX += 50;
    maxY += 50;
    svg.setAttribute('width', String(maxX - minX));
    svg.setAttribute('height', String(maxY - minY));
    svg.setAttribute('viewBox', `${minX} ${minY} ${maxX - minX} ${maxY - minY}`);
    const defs = document.createElementNS(svgNS, 'defs');
    svg.appendChild(defs);
    const colors = new Set();
    layoutedGraph.children.forEach((node) => {
        if (node.data.color) {
            colors.add(node.data.color);
        }
    });
    createArrowMarker(svgNS, defs, '#888', 'arrowhead');
    colors.forEach((color) => {
        if (color) {
            createArrowMarker(svgNS, defs, color, `arrowhead-${color.replace('#', '')}`);
        }
    });
    const graphGroup = document.createElementNS(svgNS, 'g');
    svg.appendChild(graphGroup);
    const pathsGroup = document.createElementNS(svgNS, 'g');
    const nodesGroup = document.createElementNS(svgNS, 'g');
    const labelsGroup = document.createElementNS(svgNS, 'g');
    graphGroup.appendChild(pathsGroup);
    graphGroup.appendChild(nodesGroup);
    graphGroup.appendChild(labelsGroup);
    layoutedGraph.edges.forEach((edge) => {
        const sourceNode = layoutedGraph.children.find((n) => n.id === edge.sources[0]);
        const sourceColor = sourceNode.data.color ?? '#888';
        drawEdge(svgNS, edge, pathsGroup, sourceColor);
        if (edge.data) {
            const labelText = `${edge.data.item}: ${edge.data.amount}`;
            const labelEl = document.createElementNS(svgNS, 'text');
            let x, y;
            let textAnchor = 'middle';
            if (edge.sections && edge.sections.length > 0) {
                const section = edge.sections[0];
                const points = [section.startPoint, ...(section.bendPoints ?? []), section.endPoint];
                if (points.length >= 2) {
                    const lastIndex = points.length - 1;
                    const secondLastIndex = points.length - 2;
                    const p1 = points[secondLastIndex];
                    const p2 = points[lastIndex];
                    const targetNode = layoutedGraph.children.find((n) => n.id === edge.targets[0]);
                    const safetyMargin = 15;
                    if (Math.abs(p1.x - p2.x) < 5) {
                        x = p2.x + 15;
                        y = p1.y + (p2.y - p1.y) * 0.5;
                        textAnchor = 'start';
                    }
                    else if (Math.abs(p1.y - p2.y) < 5) {
                        const nodeOffset = targetNode ? safetyMargin : 0;
                        x = p2.x - nodeOffset;
                        y = p2.y - 4;
                        textAnchor = 'end';
                    }
                    else {
                        const nodeOffset = targetNode ? safetyMargin : 0;
                        x = p2.x - nodeOffset;
                        y = p1.y + (p2.y - p1.y) * 0.8;
                        textAnchor = 'end';
                    }
                }
                else {
                    x = points[0].x;
                    y = points[0].y;
                }
            }
            else {
                x = 0;
                y = 0;
            }
            labelEl.setAttribute('x', String(x));
            labelEl.setAttribute('y', String(y - 5));
            labelEl.setAttribute('text-anchor', textAnchor);
            labelEl.setAttribute('fill', '#fff');
            labelEl.setAttribute('stroke', 'rgba(30, 30, 30, 0.8)');
            labelEl.setAttribute('stroke-width', '5px');
            labelEl.setAttribute('paint-order', 'stroke');
            labelEl.setAttribute('stroke-linejoin', 'round');
            labelEl.setAttribute('font-size', '12px');
            labelEl.textContent = labelText;
            labelsGroup.appendChild(labelEl);
        }
    });
    layoutedGraph.children.forEach((node) => {
        const nodeEl = drawNode(svgNS, node, nodesGroup);
        nodeEl.setAttribute('data-id', node.id);
    });
    return svg;
}
function createArrowMarker(svgNS, defs, color, id) {
    const marker = document.createElementNS(svgNS, 'marker');
    marker.setAttribute('id', id);
    marker.setAttribute('markerWidth', '6');
    marker.setAttribute('markerHeight', '4');
    marker.setAttribute('refX', '6');
    marker.setAttribute('refY', '2');
    marker.setAttribute('orient', 'auto');
    const polygon = document.createElementNS(svgNS, 'polygon');
    polygon.setAttribute('points', '0 0, 6 2, 0 4');
    polygon.setAttribute('fill', color);
    marker.appendChild(polygon);
    defs.appendChild(marker);
}
function drawNode(svgNS, node, parent) {
    const nodeGroup = document.createElementNS(svgNS, 'g');
    nodeGroup.classList.add('node');
    const rect = document.createElementNS(svgNS, 'rect');
    rect.setAttribute('x', String(node.x ?? 0));
    rect.setAttribute('y', String(node.y ?? 0));
    rect.setAttribute('width', String(node.width ?? 0));
    rect.setAttribute('height', String(node.height ?? 0));
    rect.setAttribute('fill', node.data.color ?? '#ddd');
    rect.setAttribute('rx', '10');
    rect.setAttribute('ry', '10');
    nodeGroup.appendChild(rect);
    const textColor = getBestTextColor(node.data.color ?? '#ddd');
    const foreignObject = document.createElementNS(svgNS, 'foreignObject');
    foreignObject.setAttribute('x', String(node.x ?? 0));
    foreignObject.setAttribute('y', String(node.y ?? 0));
    foreignObject.setAttribute('width', String(node.width ?? 0));
    foreignObject.setAttribute('height', String(node.height ?? 0));
    const div = document.createElement('div');
    div.style.width = '100%';
    div.style.height = '100%';
    div.style.display = 'flex';
    div.style.alignItems = 'center';
    div.style.justifyContent = 'center';
    div.style.textAlign = 'center';
    div.style.color = textColor;
    div.style.fontFamily = 'Arial, sans-serif';
    div.style.fontSize = '15px';
    div.style.padding = '5px';
    div.style.boxSizing = 'border-box';
    div.style.overflow = 'hidden';
    div.style.lineHeight = '1.2';
    div.innerHTML = (node.data.label ?? '').replace(/\n/g, '<br>');
    foreignObject.appendChild(div);
    nodeGroup.appendChild(foreignObject);
    parent.appendChild(nodeGroup);
    return nodeGroup;
}
function drawEdge(svgNS, edge, parent, color = '#888') {
    if (!edge.sections || edge.sections.length === 0)
        return null;
    const edgeGroup = document.createElementNS(svgNS, 'g');
    edgeGroup.classList.add('edge');
    edge.sections.forEach((section) => {
        const path = document.createElementNS(svgNS, 'path');
        let pathData = `M ${section.startPoint.x} ${section.startPoint.y}`;
        if (section.bendPoints && section.bendPoints.length > 0) {
            section.bendPoints.forEach((point) => {
                pathData += ` L ${point.x} ${point.y}`;
            });
        }
        pathData += ` L ${section.endPoint.x} ${section.endPoint.y}`;
        path.setAttribute('d', pathData);
        path.setAttribute('stroke', color);
        path.setAttribute('stroke-width', '2');
        path.setAttribute('fill', 'none');
        path.setAttribute('marker-end', `url(#arrowhead-${color.replace('#', '')})`);
        edgeGroup.appendChild(path);
    });
    parent.appendChild(edgeGroup);
    return edgeGroup;
}
