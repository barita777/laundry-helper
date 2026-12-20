const FABRIC_RULES = {
    cotton: { name: "Хлопок / Лён", maxTemp: 60, delicate: false, heavy: false },
    synthetics: { name: "Синтетика", maxTemp: 40, delicate: false, heavy: false },
    denim: { name: "Джинса", maxTemp: 40, delicate: false, heavy: true },
    wool: { name: "Шерсть / Кашемир", maxTemp: 30, delicate: true, heavy: false },
    delicate: { name: "Шёлк / Деликатные", maxTemp: 30, delicate: true, heavy: false }
};

const COLOR_NAMES = {
    white: "Белый",
    light: "Светлый / Бежевый",
    red: "Красный / Розовый",
    yellow: "Жёлтый / Оранжевый",
    green: "Зелёный",
    blue: "Синий / Голубой",
    purple: "Фиолетовый",
    dark: "Тёмный / Чёрный"
};

let basket = [];

const itemNameInput = document.getElementById("itemName");
const itemColorSelect = document.getElementById("itemColor");
const itemFabricSelect = document.getElementById("itemFabric");
const addBtn = document.getElementById("addBtn");
const clearBtn = document.getElementById("clearBtn");
const basketList = document.getElementById("basketList");
const countSpan = document.getElementById("count");
const resultBox = document.getElementById("resultBox");

addBtn.addEventListener("click", () => {
    const color = itemColorSelect.value;
    const fabric = itemFabricSelect.value;
    let name = itemNameInput.value.trim();

    if (!name) {
        name = `${COLOR_NAMES[color]} (${FABRIC_RULES[fabric].name.split(" ")[0].toLowerCase()})`;
    }

    basket.push({ id: Date.now(), name, color, fabric });
    itemNameInput.value = "";
    renderBasket();
});

itemNameInput.addEventListener("keypress", (e) => {
    if (e.key === "Enter") {
        addBtn.click();
    }
});

clearBtn.addEventListener("click", () => {
    basket = [];
    renderBasket();
});

function removeItem(id) {
    basket = basket.filter(item => item.id !== id);
    renderBasket();
}

function renderBasket() {
    countSpan.textContent = basket.length;
    basketList.innerHTML = "";

    if (basket.length === 0) {
        basketList.innerHTML = '<li class="empty-msg">Корзина пуста. Добавь минимум две вещи.</li>';
        resultBox.classList.add("hidden");
        return;
    }

    basket.forEach(item => {
        const li = document.createElement("li");
        li.className = "basket-item";
        li.innerHTML = `
            <div class="item-info">
                <strong>${item.name}</strong>
                <span>${COLOR_NAMES[item.color]} • ${FABRIC_RULES[item.fabric].name}</span>
            </div>
            <button class="remove-btn" onclick="removeItem(${item.id})">✕</button>
        `;
        basketList.appendChild(li);
    });

    if (basket.length >= 2) {
        analyzeWash();
    } else {
        resultBox.classList.add("hidden");
    }
}

function analyzeWash() {
    const colors = basket.map(i => i.color);
    const fabrics = basket.map(i => i.fabric);

    let errors = [];
    let warnings = [];

    const uniqueColors = [...new Set(colors)];
    const hasWhite = colors.includes("white");
    const hasLight = colors.includes("light");
    const hasDark = colors.includes("dark");
    const vividColors = uniqueColors.filter(c => !["white", "light", "dark"].includes(c));

    if (hasWhite && (hasDark || vividColors.length > 0)) {
        errors.push("Белые вещи нельзя стирать с цветными или тёмными — белый цвет окрасится или посереет.");
    }

    if (hasWhite && hasLight) {
        warnings.push("Белое и светлое (бежевое/серое) лучше стирать отдельно, но допустимо вместе при 30 °C.");
    }

    if (vividColors.length >= 2) {
        if (vividColors.includes("red") && (vividColors.includes("blue") || vividColors.includes("green") || vividColors.includes("yellow"))) {
            errors.push("Красный пигмент очень неустойчив: при стирке с синим, зелёным или жёлтым вещи полиняют и испортят оттенок.");
        } else if (vividColors.includes("yellow") && (vividColors.includes("blue") || vividColors.includes("purple") || vividColors.includes("green"))) {
            errors.push("Светло-жёлтые и оранжевые вещи окрасятся при совместной стирке с синим, зелёным или фиолетовым.");
        } else {
            warnings.push("В корзине вещи разных цветов — стирайте строго в холодной воде (30 °C) с салфеткой-ловушкой цвета.");
        }
    }

    if (hasDark && vividColors.length > 0) {
        if (vividColors.includes("yellow") || vividColors.includes("green")) {
            errors.push("Жёлтые и зелёные вещи нельзя стирать с чёрными — они потемнеют и станут грязного оттенка.");
        } else {
            warnings.push("Тёмные и насыщенные цветные вещи можно стирать вместе только при 30 °C, если они уже не линяют.");
        }
    }

    const hasDelicate = fabrics.some(f => FABRIC_RULES[f].delicate);
    const hasHeavy = fabrics.some(f => FABRIC_RULES[f].heavy);
    const hasWool = fabrics.includes("wool");

    if (hasDelicate && hasHeavy) {
        errors.push("Тяжёлая джинса при отжиме повредит деликатные ткани или шерсть.");
    }
    if (hasWool && basket.some(i => i.fabric !== "wool")) {
        warnings.push("Шерсть требует специального режима и геля без энзимов, лучше стирать её отдельно.");
    }

    const safeTemp = Math.min(...fabrics.map(f => FABRIC_RULES[f].maxTemp));
    const modeText = hasDelicate
        ? `Деликатный режим, ${safeTemp} °C, отжим до 400 об/мин`
        : `Повседневный / Синтетика, ${safeTemp} °C, отжим до 800 об/мин`;

    resultBox.classList.remove("hidden", "result-ok", "result-warn", "result-bad");

    if (errors.length > 0) {
        resultBox.classList.add("result-bad");
        resultBox.innerHTML = `
            <h3>❌ Стирать вместе нельзя</h3>
            <ul>${errors.map(e => `<li>${e}</li>`).join("")}</ul>
            ${warnings.length ? `<ul>${warnings.map(w => `<li>${w}</li>`).join("")}</ul>` : ""}
        `;
    } else if (warnings.length > 0) {
        resultBox.classList.add("result-warn");
        resultBox.innerHTML = `
            <h3>⚠️ Можно, но с осторожностью</h3>
            <ul>${warnings.map(w => `<li>${w}</li>`).join("")}</ul>
            <div class="mode-badge">Рекомендуемый режим: ${modeText}</div>
        `;
    } else {
        resultBox.classList.add("result-ok");
        resultBox.innerHTML = `
            <h3>✅ Отлично! Вещи полностью совместимы</h3>
            <p>Конфликтов по цвету и типу ткани не обнаружено.</p>
            <div class="mode-badge">Рекомендуемый режим: ${modeText}</div>
        `;
    }
}


const NLP_DICTIONARY = {
    colors: {
        white: ["бел", "белоснеж", "молочн", "айвори"],
        light: ["светл", "бежев", "кремов", "пастельн", "сер"],
        red: ["красн", "бордов", "розов", "малинов", "алый"],
        yellow: ["желт", "жёлт", "оранжев", "лимон", "горчич"],
        green: ["зелен", "зелён", "салатов", "хаки", "изумруд"],
        blue: ["син", "голуб", "бирюз", "индиго"],
        purple: ["фиолетов", "сирен", "лилов", "пурпур"],
        dark: ["черн", "чёрн", "темн", "тёмн", "графит", "шоколад", "коричнев"]
    },
    exactFabrics: {
        wool: ["шерст", "кашемир", "меринос", "мохер", "ангор"],
        delicate: ["шелк", "шёлк", "атлас", "шифон", "кружев", "деликат", "капрон", "гипюр"],
        denim: ["джинс", "деним"],
        synthetics: ["синтет", "полиэстер", "эластан", "нейлон", "акрил", "флис", "мембран"],
        cotton: ["хлоп", "х/б", "лен", "льн", "бяз", "трикотаж", "ситец"]
    },
    garmentHints: {
        wool: ["вяза", "свитер", "джемпер", "кардиган", "варежк", "шарф"],
        delicate: ["нижн", "бель", "блузк", "пеньюар"],
        synthetics: ["спортив", "куртк", "ветровк", "пуховик", "купальник"],
        cotton: ["футбол", "носк", "майк", "рубаш", "полотенц", "простын", "пододеяльник"]
    }
};

itemNameInput.addEventListener("input", () => {
    const text = itemNameInput.value.toLowerCase();

    for (const [colorKey, stems] of Object.entries(NLP_DICTIONARY.colors)) {
        if (stems.some(stem => text.includes(stem))) {
            itemColorSelect.value = colorKey;
            break;
        }
    }

    let fabricFound = false;
    for (const [fabricKey, stems] of Object.entries(NLP_DICTIONARY.exactFabrics)) {
        if (stems.some(stem => text.includes(stem))) {
            itemFabricSelect.value = fabricKey;
            fabricFound = true;
            break;
        }
    }

    if (!fabricFound) {
        for (const [fabricKey, stems] of Object.entries(NLP_DICTIONARY.garmentHints)) {
            if (stems.some(stem => text.includes(stem))) {
                itemFabricSelect.value = fabricKey;
                break;
            }
        }
    }
});

const photoInput = document.getElementById("photoInput");
const photoPreviewBox = document.getElementById("photoPreviewBox");
const photoPreview = document.getElementById("photoPreview");
const aiStatus = document.getElementById("aiStatus");

photoInput.addEventListener("change", (e) => {
    const file = e.target.files[0];
    if (!file) return;

    const fileName = file.name.toLowerCase();
    const reader = new FileReader();

    reader.onload = (event) => {
        photoPreview.onload = () => {
            const analysis = analyzeImagePixels(photoPreview, fileName);

            itemColorSelect.value = analysis.color;
            itemFabricSelect.value = analysis.fabric;
            itemNameInput.value = `${COLOR_NAMES[analysis.color]}: ${analysis.label}`;

            photoPreviewBox.classList.remove("hidden");
            aiStatus.textContent = `✅ Распознано: ${analysis.label} (${COLOR_NAMES[analysis.color].toLowerCase()}, ${FABRIC_RULES[analysis.fabric].name.toLowerCase()})`;
        };
        photoPreview.src = event.target.result;
    };
    reader.readAsDataURL(file);
});

function analyzeImagePixels(img, fileName) {
    const canvas = document.createElement("canvas");
    const ctx = canvas.getContext("2d");
    canvas.width = 60;
    canvas.height = 60;
    ctx.drawImage(img, 0, 0, 60, 60);

    const imgData = ctx.getImageData(18, 18, 24, 24).data;
    let r = 0, g = 0, b = 0, count = 0;
    let textureDiff = 0;

    for (let i = 0; i < imgData.length; i += 4) {
        r += imgData[i];
        g += imgData[i + 1];
        b += imgData[i + 2];
        count++;

        if (i >= 4) {
            const diff = Math.abs(imgData[i] - imgData[i - 4]) +
                         Math.abs(imgData[i + 1] - imgData[i - 3]) +
                         Math.abs(imgData[i + 2] - imgData[i - 2]);
            textureDiff += diff;
        }
    }

    r = Math.round(r / count);
    g = Math.round(g / count);
    b = Math.round(b / count);
    const avgTexture = textureDiff / count;

    const rNorm = r / 255, gNorm = g / 255, bNorm = b / 255;
    const max = Math.max(rNorm, gNorm, bNorm);
    const min = Math.min(rNorm, gNorm, bNorm);
    const l = (max + min) / 2;
    const d = max - min;
    const s = d === 0 ? 0 : d / (1 - Math.abs(2 * l - 1));

    let h = 0;
    if (d !== 0) {
        if (max === rNorm) h = ((gNorm - bNorm) / d + (gNorm < bNorm ? 6 : 0)) * 60;
        else if (max === gNorm) h = ((bNorm - rNorm) / d + 2) * 60;
        else h = ((rNorm - gNorm) / d + 4) * 60;
    }

    let color = "light";
    if (l < 0.22) {
        color = "dark";
    } else if (l > 0.85 && s < 0.25) {
        color = "white";
    } else if (s < 0.22) {
        color = "light";
    } else if (h >= 335 || h < 18) {
        color = "red";
    } else if (h >= 18 && h < 68) {
        color = "yellow";
    } else if (h >= 68 && h < 165) {
        color = "green";
    } else if (h >= 165 && h < 255) {
        color = "blue";
    } else {
        color = "purple";
    }

    let fabric = "cotton";
    let label = "Одежда";

    if (fileName.includes("jean") || fileName.includes("джинс")) {
        fabric = "denim"; label = "Джинсы";
    } else if (fileName.includes("wool") || fileName.includes("шерст") || fileName.includes("свитер")) {
        fabric = "wool"; label = "Свитер / Шерстяное изделие";
    } else if (fileName.includes("shirt") || fileName.includes("футбол")) {
        fabric = "cotton"; label = "Футболка";
    } else if (color === "blue" && l < 0.45) {
        fabric = "denim"; label = "Джинсовая одежда";
    } else if (avgTexture > 38) {
        fabric = "wool"; label = "Вязаное изделие";
    } else if (l > 0.75 && avgTexture < 12) {
        fabric = "delicate"; label = "Деликатная одежда";
    } else {
        fabric = "cotton"; label = "Повседневная одежда";
    }

    return { color, fabric, label };
}
