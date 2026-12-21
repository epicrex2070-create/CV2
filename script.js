
let blocks = [];
let wires = [];
let nextID = 1;
let connecting = null;
let editingBlock = null;
let running = false;

const workspace = document.getElementById("workspace");
const blockArea = document.getElementById("blocks");
const svg = document.getElementById("wires");
const consoleBox = document.getElementById("console");

const defaults = {
  event: {
    name: "Event",
    eventType: "start",
    key: "space",
    broadcast: "message1"
  },
  exec: {
    name: "Logic",
    action: "pass",
    wait: 1
  },
  value: {
    name: "Number",
    valueType: "number",
    value: 10,
    text: "Hello",
    boolean: true
  },
  output: {
    name: "Print",
    outputType: "print",
    text: "Hello World"
  }
};

function log(message) {
  consoleBox.textContent += message + "\n";
  consoleBox.scrollTop = consoleBox.scrollHeight;
}

function addBlock(type) {
  const block = {
    id: nextID++,
    type,
    x: 100 + Math.random() * 300,
    y: 80 + Math.random() * 250,
    config: structuredClone(defaults[type])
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

    const title = document.createElement("div");
    title.className = "block-title";
    title.textContent = block.config.name;

    const configure = document.createElement("button");
    configure.textContent = "⚙ Configure";
    configure.onclick = e => {
      e.stopPropagation();
      openConfig(block.id);
    };

    el.appendChild(title);
    el.appendChild(configure);

    if (block.type === "event") {
      const desc = document.createElement("div");
      desc.textContent = eventDescription(block.config);
      el.appendChild(desc);
    }

    if (block.type === "exec") {
      const desc = document.createElement("div");
      desc.textContent = block.config.action;
      el.appendChild(desc);
    }

    if (block.type === "value") {
      const desc = document.createElement("div");
      desc.textContent = getValue(block);
      el.appendChild(desc);
    }

    if (block.type === "output") {
      const desc = document.createElement("div");
      desc.textContent = block.config.outputType;
      el.appendChild(desc);
    }

    if (block.type !== "event") {
      el.appendChild(makePort("exec-in", "exec", "in", "top"));
    }

    el.appendChild(makePort("exec-out", "exec", "out", "bottom"));

    if (block.type === "value") {
      el.appendChild(makePort("value-out", "value", "out", "bottom"));
    }

    if (block.type === "output") {
      el.appendChild(makePort("value-in", "value", "in", "bottom"));
    }

    makeDraggable(el, block);
    blockArea.appendChild(el);
  });

  renderWires();
}

function makePort(name, kind, direction, position) {
  const port = document.createElement("div");
  port.className = `port ${kind} ${direction} ${position}`;
  port.dataset.port = name;

  port.addEventListener("mousedown", e => {
    e.stopPropagation();
    connecting = { port: name };
    connecting.block = Number(port.closest(".block").dataset.id);
  });

  port.addEventListener("mouseup", e => {
    e.stopPropagation();

    if (!connecting) return;

    const destination = {
      block: Number(port.closest(".block").dataset.id),
      port: name
    };

    if (connecting.block !== destination.block) {
      wires.push({
        from: connecting,
        to: destination
      });
    }

    connecting = null;
    renderWires();
  });

  return port;
}

function makeDraggable(el, block) {
  let startX, startY, origX, origY;

  el.addEventListener("mousedown", e => {
    if (
      e.target.classList.contains("port") ||
      e.target.tagName === "INPUT" ||
      e.target.tagName === "BUTTON" ||
      e.target.tagName === "SELECT"
    ) return;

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

function getPortPosition(blockID, portName) {
  const el = document.querySelector(
    `.block[data-id="${blockID}"] .port[data-port="${portName}"]`
  );

  if (!el) return null;

  const rect = el.getBoundingClientRect();
  const parent = workspace.getBoundingClientRect();

  return {
    x: rect.left - parent.left + workspace.scrollLeft + rect.width / 2,
    y: rect.top - parent.top + workspace.scrollTop + rect.height / 2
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

    path.setAttribute(
      "class",
      wire.from.port.includes("value") ? "wire value" : "wire"
    );

    svg.appendChild(path);
  });
}

function openConfig(id) {
  editingBlock = blocks.find(b => b.id === id);
  if (!editingBlock) return;

  document.getElementById("cfgName").value =
    editingBlock.config.name;

  document.getElementById("cfgType").value =
    editingBlock.type;

  buildConfigOptions(editingBlock);

  document.getElementById("configure").classList.remove("hidden");
}

function closeConfig() {
  document.getElementById("configure").classList.add("hidden");
}

function addConfigField(label, id, type, value, options = []) {
  const container = document.getElementById("cfgOptions");

  const lab = document.createElement("label");
  lab.textContent = label;
  container.appendChild(lab);

  let input;

  if (type === "select") {
    input = document.createElement("select");

    options.forEach(option => {
      const opt = document.createElement("option");
      opt.value = option.value;
      opt.textContent = option.label;
      input.appendChild(opt);
    });
  } else {
    input = document.createElement("input");
    input.type = type;
  }

  input.id = id;

  if (type === "checkbox") {
    input.checked = Boolean(value);
  } else {
    input.value = value ?? "";
  }

  container.appendChild(input);
}

function buildConfigOptions(block) {
  const container = document.getElementById("cfgOptions");
  container.innerHTML = "";

  const c = block.config;

  if (block.type === "event") {
    addConfigField("Trigger", "cfgEventType", "select", c.eventType, [
      { value: "start", label: "Green Flag / Start" },
      { value: "key", label: "Keyboard Key" },
      { value: "click", label: "Clicked" },
      { value: "broadcast", label: "Broadcast Received" },
      { value: "clone", label: "Clone Created" },
      { value: "timer", label: "Timer Trigger" },
      { value: "manual", label: "Manual Trigger" }
    ]);

    addConfigField("Key", "cfgKey", "text", c.key);
    addConfigField("Broadcast Name", "cfgBroadcast", "text", c.broadcast);
  }

  if (block.type === "exec") {
    addConfigField("Behavior", "cfgAction", "select", c.action, [
      { value: "pass", label: "Continue Execution" },
      { value: "print", label: "Print Message" },
      { value: "wait", label: "Wait" },
      { value: "stop", label: "Stop Graph" }
    ]);

    addConfigField("Wait Seconds", "cfgWait", "number", c.wait);
    addConfigField("Message", "cfgMessage", "text", c.message || "Logic executed");
  }

  if (block.type === "value") {
    addConfigField("Value Type", "cfgValueType", "select", c.valueType, [
      { value: "number", label: "Number" },
      { value: "text", label: "Text" },
      { value: "boolean", label: "Boolean" }
    ]);

    addConfigField("Number", "cfgValue", "number", c.value);
    addConfigField("Text", "cfgText", "text", c.text);
    addConfigField("Boolean", "cfgBoolean", "checkbox", c.boolean);
  }

  if (block.type === "output") {
    addConfigField("Output Behavior", "cfgOutputType", "select", c.outputType, [
      { value: "print", label: "Print to Console" },
      { value: "alert", label: "Show Alert" },
      { value: "log", label: "Debug Log" }
    ]);

    addConfigField("Message", "cfgOutputText", "text", c.text);
  }
}

function saveConfig() {
  if (!editingBlock) return;

  const b = editingBlock;
  const c = b.config;

  c.name = document.getElementById("cfgName").value;

  if (b.type === "event") {
    c.eventType = document.getElementById("cfgEventType").value;
    c.key = document.getElementById("cfgKey").value.toLowerCase();
    c.broadcast = document.getElementById("cfgBroadcast").value;
  }

  if (b.type === "exec") {
    c.action = document.getElementById("cfgAction").value;
    c.wait = Number(document.getElementById("cfgWait").value);
    c.message = document.getElementById("cfgMessage").value;
  }

  if (b.type === "value") {
    c.valueType = document.getElementById("cfgValueType").value;
    c.value = Number(document.getElementById("cfgValue").value);
    c.text = document.getElementById("cfgText").value;
    c.boolean = document.getElementById("cfgBoolean").checked;
  }

  if (b.type === "output") {
    c.outputType = document.getElementById("cfgOutputType").value;
    c.text = document.getElementById("cfgOutputText").value;
  }

  closeConfig();
  render();
}

function deleteConfiguredBlock() {
  if (!editingBlock) return;

  const id = editingBlock.id;

  blocks = blocks.filter(b => b.id !== id);
  wires = wires.filter(w => w.from.block !== id && w.to.block !== id);

  editingBlock = null;
  closeConfig();
  render();
}

function eventDescription(c) {
  if (c.eventType === "start") return "When graph starts";
  if (c.eventType === "key") return "When key " + c.key + " pressed";
  if (c.eventType === "click") return "When clicked";
  if (c.eventType === "broadcast") return "When message: " + c.broadcast;
  if (c.eventType === "clone") return "When clone starts";
  if (c.eventType === "timer") return "Timer trigger";
  return "Manual trigger";
}

function getValue(block) {
  const c = block.config;

  if (c.valueType === "number") return c.value;
  if (c.valueType === "text") return c.text;
  if (c.valueType === "boolean") return c.boolean;

  return null;
}

function getNextBlocks(id) {
  return wires
    .filter(w =>
      w.from.block === id &&
      w.from.port === "exec-out" &&
      w.to.port === "exec-in"
    )
    .map(w => blocks.find(b => b.id === w.to.block))
    .filter(Boolean);
}

function getInputValue(block) {
  const wire = wires.find(w =>
    w.to.block === block.id &&
    w.to.port === "value-in"
  );

  if (!wire) return null;

  const source = blocks.find(b => b.id === wire.from.block);

  if (!source || source.type !== "value") return null;

  return getValue(source);
}

async function executeBlock(id, depth = 0) {
  if (!running) return;

  if (depth > 50) {
    log("Execution stopped: maximum chain depth reached.");
    return;
  }

  const block = blocks.find(b => b.id === id);
  if (!block) return;

  if (block.type === "exec") {
    if (block.config.action === "print") {
      log(block.config.message);
    }

    if (block.config.action === "wait") {
      await new Promise(resolve =>
        setTimeout(resolve, Math.max(0, block.config.wait * 1000))
      );
    }

    if (block.config.action === "stop") {
      stopGraph();
      return;
    }
  }

  if (block.type === "output") {
    const value = getInputValue(block);
    const message = value !== null ? value : block.config.text;

    if (block.config.outputType === "alert") {
      alert(message);
    } else {
      log(message);
    }
  }

  for (const next of getNextBlocks(id)) {
    await executeBlock(next.id, depth + 1);
  }
}

function triggerEvent(eventType, data = {}) {
  blocks
    .filter(b => b.type === "event" && b.config.eventType === eventType)
    .filter(b => {
      if (eventType === "key") {
        return b.config.key === data.key;
      }

      if (eventType === "broadcast") {
        return b.config.broadcast === data.message;
      }

      return true;
    })
    .forEach(b => {
      getNextBlocks(b.id).forEach(next => executeBlock(next.id));
    });
}

function runGraph() {
  running = true;
  consoleBox.textContent = "Graph started.\n";
  triggerEvent("start");
}

function stopGraph() {
  running = false;
  log("Graph stopped.");
}

function clearGraph() {
  blocks = [];
  wires = [];
  render();
  consoleBox.textContent = "";
}

document.addEventListener("keydown", e => {
  if (!running) return;
  triggerEvent("key", { key: e.key.toLowerCase() });
});

document.addEventListener("click", e => {
  const blockEl = e.target.closest(".block");
  if (!blockEl) return;

  const block = blocks.find(
    b => b.id === Number(blockEl.dataset.id)
  );

  if (block && block.type === "event" && block.config.eventType === "click") {
    triggerEvent("click");
  }
});

addBlock("event");
addBlock("exec");
addBlock("value");
addBlock("output");

render();
