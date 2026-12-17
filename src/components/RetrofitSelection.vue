<template>
  <div>
    <div class="text-subtitle1 q-pt-md text-weight-medium"
      >Choose Passive Retrofit Package</div
    >
    <q-option-group dense :options="passiveOptions" v-model="passive">
      <template #label="opt">
        <div class="row items-center">
          <span
            :title="
              JSON.stringify(opt.value?.values).substring(1).replace('}', '')
            "
            >{{ opt.label }}
            {{ opt.value.name == defaultPassive.name ? "(Default)" : "" }}</span
          >
        </div>
      </template>
    </q-option-group>

    <div class="text-subtitle1 q-pt-md text-weight-medium"
      >Choose Heating Retrofit</div
    >
    <q-option-group
      :options="heatingOptions"
      type="radio"
      v-model="heating"
      dense
    >
      <template #label="opt">
        <div class="row items-center">
          <span
            >{{ opt.label }}
            {{ opt.value.name == defaultHeating.name ? "(Default)" : "" }}</span
          >
        </div>
      </template>
    </q-option-group>

    <div class="text-subtitle1 q-pt-md text-weight-medium"
      >Choose Cooling Retrofit</div
    >
    <q-option-group
      :options="coolingOptions"
      type="radio"
      v-model="cooling"
      dense
    >
      <template #label="opt">
        <div class="row items-center">
          <span
            >{{ opt.label }}
            {{ opt.value.name == defaultCooling.name ? "(Default)" : "" }}</span
          >
        </div>
      </template>
    </q-option-group>
  </div>
</template>

<script setup lang="ts">
import { QOptionGroup } from "quasar";
import type {
  ActiveRetrofit,
  ActiveRetrofitValue,
  PassiveRetrofitValue,
  RetrofitPackage
} from "@/models/retrofit";

// The radio groups for choosing the passive, heating and cooling retrofits of the computation panel.
// The selection is exposed as three models, one per group.
defineProps<{
  passiveOptions: RetrofitPackage[];
  heatingOptions: ActiveRetrofit[];
  coolingOptions: ActiveRetrofit[];
  // The retrofits that get a (Default) label behind them.
  defaultPassive: PassiveRetrofitValue;
  defaultHeating: ActiveRetrofitValue;
  defaultCooling: ActiveRetrofitValue;
}>();

const passive = defineModel<PassiveRetrofitValue>("passive", {
  required: true
});
const heating = defineModel<ActiveRetrofitValue>("heating", {
  required: true
});
const cooling = defineModel<ActiveRetrofitValue>("cooling", {
  required: true
});
</script>
