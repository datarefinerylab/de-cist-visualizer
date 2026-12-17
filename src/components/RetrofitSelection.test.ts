import { describe, expect, it } from "vitest";
import { mount } from "@vue/test-utils";
import { Quasar } from "quasar";
import type { PassiveRetrofitValue } from "@/models/retrofit";
import RetrofitSelection from "@/components/RetrofitSelection.vue";
import {
  ACTIVE_COOLING_RETROFITS,
  ACTIVE_HEATING_RETROFITS,
  DEFAULT_COOLING_RETROFIT,
  DEFAULT_HEATING_RETROFIT,
  DEFAULT_PASSIVE_RETROFIT,
  PASSIVE_RETROFITS
} from "@/models/retrofitOptions";

function mountSelection(selected: { passive?: PassiveRetrofitValue } = {}) {
  return mount(RetrofitSelection, {
    global: { plugins: [Quasar] },
    props: {
      passiveOptions: PASSIVE_RETROFITS,
      heatingOptions: ACTIVE_HEATING_RETROFITS,
      coolingOptions: ACTIVE_COOLING_RETROFITS,
      defaultPassive: DEFAULT_PASSIVE_RETROFIT,
      defaultHeating: DEFAULT_HEATING_RETROFIT,
      defaultCooling: DEFAULT_COOLING_RETROFIT,
      passive: selected.passive ?? DEFAULT_PASSIVE_RETROFIT,
      heating: DEFAULT_HEATING_RETROFIT,
      cooling: DEFAULT_COOLING_RETROFIT
    }
  });
}

// The radio buttons of a group, which is found by its heading.
function radios(wrapper: ReturnType<typeof mountSelection>, heading: string) {
  const headingEl = wrapper
    .findAll(".text-subtitle1")
    .find(h => h.text() === heading);
  if (!headingEl) throw new Error(`No heading ${heading}`);
  const group = headingEl.element.nextElementSibling;
  if (!group) throw new Error(`No group below ${heading}`);
  return Array.from(group.querySelectorAll<HTMLElement>('[role="radio"]'));
}

describe("RetrofitSelection", () => {
  it("shows all options of the three groups", () => {
    const wrapper = mountSelection();

    expect(radios(wrapper, "Choose Passive Retrofit Package")).toHaveLength(
      PASSIVE_RETROFITS.length
    );
    expect(radios(wrapper, "Choose Heating Retrofit")).toHaveLength(
      ACTIVE_HEATING_RETROFITS.length
    );
    expect(radios(wrapper, "Choose Cooling Retrofit")).toHaveLength(
      ACTIVE_COOLING_RETROFITS.length
    );
  });

  it("checks the selected option of each group and labels the defaults", () => {
    const wrapper = mountSelection();

    const checked = (heading: string) =>
      radios(wrapper, heading)
        .filter(r => r.getAttribute("aria-checked") === "true")
        .map(r => r.textContent?.replace(/\s+/g, " ").trim());

    expect(checked("Choose Passive Retrofit Package")).toEqual([
      "None (Default)"
    ]);
    expect(checked("Choose Heating Retrofit")).toEqual([
      "Gas Boiler (Default)"
    ]);
    expect(checked("Choose Cooling Retrofit")).toEqual(["None (Default)"]);
  });

  it("emits the chosen heating retrofit", async () => {
    const wrapper = mountSelection();
    const heatPump = ACTIVE_HEATING_RETROFITS.find(
      r => r.value.name === "retrofit_heat_pump"
    )!;
    const index = ACTIVE_HEATING_RETROFITS.indexOf(heatPump);

    radios(wrapper, "Choose Heating Retrofit")[index]!.click();
    await wrapper.vm.$nextTick();

    expect(wrapper.emitted("update:heating")).toEqual([[heatPump.value]]);
    expect(wrapper.emitted("update:cooling")).toBeUndefined();
    expect(wrapper.emitted("update:passive")).toBeUndefined();
  });

  it("emits the chosen cooling retrofit", async () => {
    const wrapper = mountSelection();
    const airco = ACTIVE_COOLING_RETROFITS.find(
      r => r.value.name === "retrofit_dx_airco"
    )!;

    radios(wrapper, "Choose Cooling Retrofit")[
      ACTIVE_COOLING_RETROFITS.indexOf(airco)
    ]!.click();
    await wrapper.vm.$nextTick();

    expect(wrapper.emitted("update:cooling")).toEqual([[airco.value]]);
  });

  it("emits the chosen passive package", async () => {
    const wrapper = mountSelection();
    const shallow = PASSIVE_RETROFITS.find(r => r.value.name === "shallow")!;

    radios(wrapper, "Choose Passive Retrofit Package")[
      PASSIVE_RETROFITS.indexOf(shallow)
    ]!.click();
    await wrapper.vm.$nextTick();

    expect(wrapper.emitted("update:passive")).toEqual([[shallow.value]]);
  });

  it("checks the option of the passive model", () => {
    const shallow = PASSIVE_RETROFITS.find(r => r.value.name === "shallow")!;
    const wrapper = mountSelection({ passive: shallow.value });

    const checked = radios(wrapper, "Choose Passive Retrofit Package").filter(
      r => r.getAttribute("aria-checked") === "true"
    );
    expect(checked.map(r => r.textContent?.trim())).toEqual(["Shallow"]);
  });
});
