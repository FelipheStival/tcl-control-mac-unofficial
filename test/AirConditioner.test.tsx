// @vitest-environment jsdom
import { cleanup, render } from '@testing-library/react';
import { afterEach, expect, test } from 'vitest';
import { AirConditioner } from '../src/renderer/components/AirConditioner';
import { AcMode } from '../src/shared/enums/AcMode';
import { FanLevel } from '../src/shared/enums/FanLevel';

afterEach(cleanup);

test('ligado mostra o visor e o vento', () => {
    const { container } = render(<AirConditioner power temperature={21} mode={AcMode.Cool} />);

    expect(container.querySelector('.air-conditioner.on')).toBeTruthy();
    expect(container.querySelector('.display')!.textContent).toBe('21');
    expect(container.querySelector('.wind')).toBeTruthy();
});

test('desligado fica sem visor e sem vento', () => {
    const { container } = render(<AirConditioner power={false} temperature={21} />);

    expect(container.querySelector('.air-conditioner.off')).toBeTruthy();
    expect(container.querySelector('.display')).toBeNull();
    expect(container.querySelector('.wind')).toBeNull();
});

test.each([
    [undefined, '1.4s'],
    [FanLevel.Mute, '2.2s'],
    [FanLevel.Turbo, '0.8s'],
])('o vento corre mais com a ventilação mais forte (%s: %s)', (fan, time) => {
    const { container } = render(<AirConditioner power temperature={21} fan={fan} />);

    const unit = container.querySelector<HTMLElement>('.air-conditioner')!;
    expect(unit.style.getPropertyValue('--wind-time')).toBe(time);
});

test('um modo desconhecido do aparelho desenha o visor sem ícone', () => {
    const { container } = render(<AirConditioner power temperature={21} mode={9 as AcMode} />);

    expect(container.querySelector('.display')!.textContent).toBe('21');
    expect(container.querySelector('.display .icon')).toBeNull();
});

test('a tampa continua no aparelho ligado ou desligado, para poder abrir e fechar', () => {
    const { container, rerender } = render(<AirConditioner power={false} temperature={21} />);
    const flap = container.querySelector('.vent .flap');
    expect(flap).toBeTruthy();

    rerender(<AirConditioner power temperature={21} />);

    expect(container.querySelector('.vent .flap')).toBe(flap);
});
