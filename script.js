
let blocks = [];
let wires = [];
let nextID = 1;
let connecting = null;

const workspace = document.getElementById("workspace");
const blockArea = document.getElementById("blocks");
const svg = document.getElementById("wires");

function addBlock(type) {
  const id = nextID++;

  const names = {
    event: "EVENT: On Start",
    exec: "LOGIC: Execute",
    value: "VALUE: Number",
    output: "OUTPUT: Print"
  };

  const block = {
    id,
    type,
    name: names[type],
    x: 80 + Math.random() * 250,
    y: 60 + Math.random() * 250
  };

  blocks.push(block);
  render();
}

function render() {
  blockArea.innerHTML = "";

  blocks.forEach(block => {
    const el = document.createElement("div");
    el.className = "block " + block.type;
    el.style.left = block.x + "px";
    el.style.top = block.y + "px";
    el.dataset.id = block.id;

    el.innerHTML = `
      <strong>${block.name}</strong>
      <div class="port input" data-port="in"></div>
      <div class="port" data-port="out"></div>
    `;

    el.querySelectorAll(".port").forEach(port => {
      port.addEventListener("mousedown", e => {
        e.stopPropagation();
        connecting = {
          block: block.id,
          port: port.dataset.port
        };
      });

      port.addEventListener("mouseup", e => {
        e.stopPropagation();

        if (!connecting) return;

        const other = {
          block: block.id,
          port: port.dataset.port
        };

        if (connecting.block !== other.block) {
          wires.push({
            from: connecting,
            to: other
          });
        }

        connecting = null;
        renderWires();
      });
    });

    makeDraggable(el, block);
    blockArea.appendChild(el);
  });

  renderWires();
}

function makeDraggable(el, block) {
  let startX, startY, origX, origY;

  el.addEventListener("mousedown", e => {
    if (e.target.classList.contains("port")) return;

    startX = e.clientX;
    startY = e.clientY;
    origX = block.x;
    origY = block.y;

    function move(ev) {
      block.x = origX + ev.clientX - startX;
      block.y = origY + ev.clientY - startY;
      el.style.left = block.x + "px";
      el.style.top = block.y + "px";
      renderWires();
    }

    function up() {
      document.removeEventListener("mousemove", move);
      document.removeEventListener("mouseup", up);
    }

    document.addEventListener("mousemove", move);
    document.addEventListener("mouseup", up);
  });
}

function getPortPosition(blockID, portType) {
  const el = document.querySelector(
    `.block[data-id="${blockID}"] .port.${portType === "in" ? "input" : ""}`
  );

  if (!el) return null;

  const rect = el.getBoundingClientRect();
  const parent = workspace.getBoundingClientRect();

  return {
    x: rect.left - parent.left + rect.width / 2,
    y: rect.top - parent.top + rect.height / 2
  };
}

function renderWires() {
  svg.innerHTML = "";

  wires.forEach(wire => {
    const a = getPortPosition(wire.from.block, wire.from.port);
    const b = getPortPosition(wire.to.block, wire.to.port);

    if (!a || !b) return;

    const curve = Math.max(60, Math.abs(b.x - a.x) * 0.5);

    const path = document.createElementNS(
      "http://www.w3.org/2000/svg",
      "path"
    );

    path.setAttribute(
      "d",
      `M ${a.x} ${a.y} C ${a.x + curve} ${a.y}, ${b.x - curve} ${b.y}, ${b.x} ${b.y}`
    );

    path.setAttribute("class", "wire");
    svg.appendChild(path);
  });
}

function runGraph() {
  alert("CV2 graph prototype: execution system is not connected yet.");
}

function stopGraph() {
  alert("Graph stopped.");
}

addBlock("event");
addBlock("exec");
addBlock("output");
