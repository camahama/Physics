const NS = 'http://www.w3.org/1998/Math/MathML';

function equation(markup: string, label: string): MathMLElement {
  const math = document.createElementNS(NS, 'math');
  math.setAttribute('display', 'block');
  math.setAttribute('aria-label', label);
  math.classList.add('bf-equation');
  // Markup is defined locally; no user input is interpolated.
  math.innerHTML = `<mrow>${markup}</mrow>`;
  return math;
}

const half = '<mfrac><mn>1</mn><mn>2</mn></mfrac>';
const squaredSpeed = '<msup><mi>v</mi><mn>2</mn></msup>';

export function bernoulliEquation(swedish: boolean): MathMLElement {
  return equation(
    `<mi>p</mi><mo>+</mo>${half}<mi>ρ</mi>${squaredSpeed}<mo>+</mo><mi>ρ</mi><mi>g</mi><mi>z</mi><mo>=</mo><mtext>${swedish ? 'konstant' : 'constant'}</mtext>`,
    swedish ? 'p plus rho v i kvadrat genom två plus rho g z är konstant' : 'p plus one half rho v squared plus rho g z equals a constant',
  );
}

export function venturiEquations(swedish: boolean): HTMLElement {
  const group = document.createElement('div');
  const sub = (symbol: string, index: number) => `<msub><mi>${symbol}</mi><mn>${index}</mn></msub>`;
  const speedSquared = (index: number) => `<msubsup><mi>v</mi><mn>${index}</mn><mn>2</mn></msubsup>`;
  group.append(
    equation(`${sub('A',1)}${sub('v',1)}<mo>=</mo>${sub('A',2)}${sub('v',2)}`,
      swedish ? 'A ett v ett är lika med A två v två' : 'A one v one equals A two v two'),
    equation(`${sub('p',1)}<mo>−</mo>${sub('p',2)}<mo>=</mo><mi>ρ</mi><mi>g</mi><mi>Δ</mi><mi>h</mi><mo>=</mo>${half}<mi>ρ</mi><mo>(</mo>${speedSquared(2)}<mo>−</mo>${speedSquared(1)}<mo>)</mo>`,
      swedish ? 'Tryckskillnaden är rho g delta h, lika med rho genom två gånger skillnaden i hastigheternas kvadrater' : 'Pressure difference equals rho g delta h, equal to one half rho times the difference in squared speeds'),
  );
  return group;
}

export function bernoulliLaw(swedish: boolean): HTMLElement {
  const section = document.createElement('section');
  section.className = 'bf-law';
  const heading = document.createElement('h2');
  heading.textContent = swedish ? 'Bernoullis lag' : 'Bernoulli’s law';
  section.append(heading, bernoulliEquation(swedish));
  return section;
}
