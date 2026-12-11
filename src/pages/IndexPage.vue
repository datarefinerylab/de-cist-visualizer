<template>
  <svg
    style="
      position: absolute;
      width: 1px;
      height: 1px;
      opacity: 0;
      overflow: hidden;
      pointer-events: none;
    "
    xmlns="http://www.w3.org/2000/svg"
  ></svg>
  <div class="fit row">
    <!-- The side-panel div -->
    <div class="col-auto" style="overflow-y: scroll; height: 100%; width: 28%">
      <!-- Expansion panel for the retrofit computations. -->
      <q-expansion-item
        v-model="showComputedFeatures"
        icon="science"
        label="Building Retrofit Computations"
        caption="Choose retrofit packages and predict impact"
      >
        <q-form @submit="predict" @reset="">
          <div class="q-px-sm q-ma-sm">
            <q-space />
            <!-- NOTE: All headings in the panel use this combination of classes. -->
            <div class="text-subtitle1 q-pt-xs text-weight-medium"
              >Selection</div
            >

            <div class="bg-blue-grey-1" style="min-height: 64px">
              <q-chip
                size="sm"
                removable
                class="text-white"
                :color="
                  buildingIdToVisualize == building ? 'positive' : 'primary'
                "
                @remove="
                  selectBuildings(
                    selectedBuildingIds.filter(v => v != building)
                  )
                "
                @click="
                  highlightBuilding(building);
                  buildingIdToVisualize = building;
                "
                v-for="building in selectedBuildingIds"
                >{{ building }}</q-chip
              >
            </div>
            <div class="text-subtitle1 q-pt-md text-weight-medium"
              >Retrofit Information Selected Buildings</div
            >
            <q-table
              dense
              flat
              hide-bottom
              :columns="
                ['name', ...RETROFIT_VALUES].map(r => ({
                  name: r,
                  label: retrofitStyle[r]?.label.split(' ')[0] ?? '',
                  format: (val, row) =>
                    `${isNumber(row[r]) ? row[r]?.toFixed(2) : row[r]}` + ` `,
                  headerStyle: 'width: 8px',
                  autoWidth: false
                }))
              "
              :rows="[
                {
                  name: beforeRetrofitData.name,
                  ...beforeRetrofitData.selected
                },
                {
                  name: afterRetrofitData.name,
                  ...afterRetrofitData.selected
                }
              ]"
              row-key="name"
            />
            <div
              class="text-subtitle1 q-pt-md text-weight-medium"
              style="line-height: 1.1"
              >Building Visualization</div
            >
            <div class="text-caption text-grey-7 q-pb-sm">
              Archetype:
              {{
                buildingIdToVisualize
                  ? (archetypeMap[
                      buildingProperties.get(buildingIdToVisualize)?.archetype
                    ] ?? "Unknown")
                  : "---"
              }}
            </div>
            <div class="bg-blue-grey-1">
              <q-img
                :src="`api/idf/?bag_id=${buildingIdToVisualize}&user_id=${user_uuid}`"
                style="margin: auto"
                width="128"
                height="128"
                :ratio="16 / 10"
              >
              </q-img>
            </div>

            <q-separator></q-separator>
            <div class="text-subtitle1 q-pt-md text-weight-medium"
              >Choose Passive Retrofit Package</div
            >
            <q-option-group
              dense
              :options="retrofits"
              v-model="passiveRetrofit"
            >
              <!-- TODO: Make this analogous to the active retrofits, instead of hardcoding first item as default. -->
              <template #label-0="opt">
                <div class="row items-center">
                  <span>{{ opt.label }} (Default)</span>
                </div>
              </template>
              <template #label="opt">
                <div class="row items-center">
                  <span
                    :title="
                      JSON.stringify(opt.value?.values)
                        .substring(1)
                        .replace('}', '')
                    "
                    >{{ opt.label }}</span
                  >
                </div>
              </template>
            </q-option-group>

            <div class="text-subtitle1 q-pt-md text-weight-medium"
              >Choose Heating Retrofit</div
            >
            <q-option-group
              :options="activeHeatingRetrofits"
              type="radio"
              v-model="heatingRetrofit"
              dense
            >
              <template #label="opt">
                <div class="row items-center">
                  <span
                    >{{ opt.label }}
                    {{
                      opt.value.name ==
                      activeHeatingRetrofits[defaultHeatingRetrofitIndex]?.value
                        .name
                        ? "(Default)"
                        : ""
                    }}</span
                  >
                </div>
              </template>
            </q-option-group>

            <div class="text-subtitle1 q-pt-md text-weight-medium"
              >Choose Cooling Retrofit</div
            >
            <q-option-group
              :options="activeCoolingRetrofits"
              type="radio"
              v-model="coolingRetrofit"
              dense
            >
              <template #label="opt">
                <div class="row items-center">
                  <span
                    >{{ opt.label }}
                    {{
                      opt.value.name ==
                      activeCoolingRetrofits[defaultCoolingRetrofitIndex]?.value
                        .name
                        ? "(Default)"
                        : ""
                    }}</span
                  >
                </div>
              </template></q-option-group
            >

            <div class="q-gutter-md q-py-md">
              <q-btn
                class="q-mt-md"
                label="Apply Retrofit"
                type="submit"
                color="primary"
                :loading="busy"
                :disable="busy"
              />

              <q-btn
                class="q-mt-md"
                label="Reset All Retrofits"
                @click="reset"
                color="negative"
                type="button"
                :loading="busy"
                :disable="busy"
              />
            </div>
          </div>
        </q-form>
      </q-expansion-item>
      <!-- Expansion panel for the social features. -->
      <q-expansion-item
        v-model="showSocialFeatures"
        icon="map"
        label="Social Feature Overlays"
        caption="Activate the social feature overlays"
      >
        <div class="q-px-sm q-ma-sm">
          <div class="text-subtitle1 q-pt-xs text-weight-medium">Usage</div>
          <q-option-group
            v-model="socialFeature"
            :options="socialFeaturesUsage"
            color="primary"
            type="radio"
            dense
          />

          <div class="text-subtitle1 q-pt-md text-weight-medium">Tenure</div>
          <q-option-group
            v-model="socialFeature"
            :options="socialFeaturesTenure"
            color="primary"
            type="radio"
            dense
          />

          <div class="text-subtitle1 q-pt-md text-weight-medium"
            >Demographics</div
          >
          <q-option-group
            v-model="socialFeature"
            :options="socialFeaturesDemographic"
            color="primary"
            type="radio"
            dense
          />

          <div class="text-subtitle1 q-pt-md text-weight-medium"
            >Households</div
          >
          <q-option-group
            v-model="socialFeature"
            :options="socialFeaturesHousehold"
            color="primary"
            type="radio"
            dense
          />
          <div class="text-subtitle1 q-pt-md text-weight-medium">Financial</div>
          <q-option-group
            v-model="socialFeature"
            :options="socialFeaturesFinancial"
            color="primary"
            type="radio"
            dense
          />

          <div
            v-if="socialFeature"
            class="text-subtitle1 q-pt-md text-weight-medium"
            >Overall Distribution</div
          >

          <!-- "Histogram"-ish chart for showing the social feature distribution. -->
          <Responsive v-if="socialFeature" class="w-full">
            <template #main="{ width }">
              <Chart
                :size="{ width, height: 100 }"
                :data="hist"
                :axis="{
                  primary: {
                    type: 'linear',
                    domain: [dataLowHist, dataHighHist],
                    trigger: selectedSquareFeatureValue // NOTE: Workaround for making the VerticalMarker reactive.
                  },
                  secondary: {
                    type: 'linear',
                    ticks: 3
                  }
                }"
                :margin="{ left: 10, right: 20, top: 10, bottom: 10 }"
              >
                <template #layers>
                  <Area
                    :dataKeys="['x', 'y']"
                    type="monotone"
                    :areaStyle="{ fill: '#1976d2', stroke: '#1976d2' }"
                  />
                  <Marker
                    v-if="selectedSquareFeatureValue >= dataLowHist"
                    :value="
                      Math.min(
                        Math.max(selectedSquareFeatureValue, dataLowHist),
                        dataHighHist
                      )
                    "
                    label="Square"
                    color="#e76f51"
                    :strokeWidth="3"
                    :strokeDasharray="0"
                    axis="primary"
                  />
                </template>
              </Chart>
            </template>
          </Responsive>
          <span
            v-if="socialFeature"
            style="
              width: 100%;
              position: relative;
              text-align: center;
              display: inline-block;
              top: -15px;
            "
            >{{ socialLabel }}</span
          >
          <span v-if="socialFeature">
            <i>
              Upon selecting a square, the red vertical line indicates how that
              square relates to the overall distribution for the social feature.
              If no line appears, the selected square has no data.
            </i>
          </span>
        </div>
      </q-expansion-item>
    </div>

    <!-- The map div -->
    <div class="col-auto" style="width: 72%">
      <mgl-map
        :map-style="style"
        :center="[4.462456, 51.926517]"
        :zoom="defaultZoom"
        :attribution-control="false"
        @map:zoom="fadeSquare"
      >
        <!-- NOTE: The charts, credits, legend and tool buttons are implemented as custom controls, meaning they are pinned at one of the four corners of the screen. -->
        <mgl-custom-control
          v-if="showComputedFeatures"
          class="maplibregl-ctrl maplibregl-ctrl-group translucent"
          :position="Position.TOP_LEFT"
        >
          <div style="display: flex">
            <q-card style="width: 224px; height: 104px">
              <q-card-section horizontal class="">
                <q-card-section class="q-pr-none">
                  <q-icon name="paid" color="green" size="5em"></q-icon>
                </q-card-section>
                <q-card-section class="q-pl-sm">
                  <div class="text-h6">Credits</div>
                  <span style="display: flex">
                    <div class="text-h4">{{ credits }}</div>
                    <q-separator vertical class="q-ma-sm"></q-separator>
                    <div
                      class="text-h6"
                      :style="`color: ${retrofitCost > credits ? 'red' : 'green'}`"
                      >{{ retrofitCost < 0 ? "+" : ""
                      }}{{ retrofitCost != 0 ? -retrofitCost : "" }}</div
                    ></span
                  ><q-space></q-space>
                  <q-item>
                    <q-item-section class="text-h4"></q-item-section>

                    <q-item-section side class="text-h5"></q-item-section>
                  </q-item>
                </q-card-section>
              </q-card-section>
            </q-card>
          </div>
        </mgl-custom-control>

        <mgl-custom-control
          class="maplibregl-ctrl maplibregl-ctrl-group translucent"
          :position="Position.BOTTOM_LEFT"
        >
          <!-- Retrofit effect chart. -->
          <div style="display: flex">
            <div style="padding: 4px">
              <div
                class="text-subtitle1 text-weight-bold text-center"
                style="user-select: none"
                >Retrofit effect for selection</div
              >
              <Responsive>
                <template #main>
                  <Chart
                    :key="beforeRetrofitData.selected.heat"
                    :size="{
                      width: 300,
                      height: Math.min(1000, windowHeight - 250)
                    }"
                    :data="[
                      {
                        name: beforeRetrofitData.name,
                        ...beforeRetrofitData.selected
                      },
                      {
                        name: afterRetrofitData.name,
                        ...afterRetrofitData.selected
                      }
                    ]"
                    :margin="{
                      left: 0,
                      top: 20,
                      right: 20,
                      bottom: 0
                    }"
                    :axis="{
                      primary: {
                        type: 'band'
                      },
                      secondary: {
                        domain: [0, Math.max(maxRetroValue + 20, 400)],
                        type: 'linear',
                        ticks: 8
                      }
                    }"
                  >
                    <template #layers>
                      <Grid strokeDasharray="2,2" />
                      <Bar
                        v-for="rk in RETROFIT_VALUES"
                        :dataKeys="['name', rk]"
                        :barStyle="{ fill: retrofitStyle[rk].color }"
                      />
                    </template>

                    <!-- Graph tooltips -->
                    <!-- <template #widgets>
                      <Tooltip
                        color="black"
                        :hide-line="true"
                        :format="'_>10.2f'"
                        :config="{
                          name: { color: 'black', label: '' },
                          heat: { color: '#5b5a5a', label: 'Heating Demand' },
                          cool: { color: '#5b5a5a', label: 'Cooling Demand' },
                          elec: {
                            color: '#5b5a5a',
                            label: 'Electricity Usage (kWh/year)'
                          },
                          gas: {
                            color: '#5b5a5a',
                            label: 'Gas usage (m³/year)'
                          },
                          co2: { color: '#5b5a5a', label: 'CO² Emission' }
                        }"
                      />
                    </template> -->
                  </Chart>
                </template>
              </Responsive>
            </div>
            <!-- Legend -->

            <div style="display: flex; flex-direction: column" class="q-mr-md">
              <q-space></q-space>
              <span
                style="display: flex"
                class="vertical-middle q-pa-xs"
                v-for="value in RETROFIT_VALUES"
              >
                <svg width="16px" height="16px" class="q-mx-xs">
                  <rect
                    width="16px"
                    height="16px"
                    :fill="retrofitStyle[value].color"
                  ></rect>
                </svg>
                {{ retrofitStyle[value].label }}
                {{
                  retrofitStyle[value].unit
                    ? `(${retrofitStyle[value].unit})`
                    : ""
                }}
              </span>

              <span style="display: flex" class="vertical-middle q-pa-xs"
                ><svg width="16px" height="16px" class="q-mx-xs"></svg>
              </span>
            </div>
            <!-- Retrofit effect chart for overheating/underheating. -->

            <div style="padding: 4px; display: flex; flex-direction: column">
              <q-space></q-space>
              <div
                class="text-subtitle1 text-weight-bold text-center"
                style="user-select: none; width: 200px"
                >Over-/Underheating hours for selection</div
              >
              <Responsive>
                <template #main="{ height }">
                  <Chart
                    :key="beforeRetrofitData.selected.under"
                    :size="{
                      width: 200,
                      height: Math.min(250, windowHeight - 250)
                    }"
                    :data="[
                      {
                        name: beforeRetrofitData.name,
                        ...beforeRetrofitData.selected
                      },
                      {
                        name: afterRetrofitData.name,
                        ...afterRetrofitData.selected
                      }
                    ]"
                    :margin="{
                      left: 0,
                      top: 20,
                      right: 20,
                      bottom: 0
                    }"
                    :axis="{
                      primary: {
                        type: 'band'
                      },
                      secondary: {
                        domain: [0, Math.max(maxRetroValueExtra + 20, 30000)],
                        type: 'linear',
                        ticks: 8
                      }
                    }"
                  >
                    <template #layers>
                      <Grid strokeDasharray="2,2" />
                      <Bar
                        v-for="rk in RETROFIT_VALUES_EXTRA"
                        :dataKeys="['name', rk]"
                        :barStyle="{ fill: retrofitStyle[rk].color }"
                      />
                      <Labels
                        v-for="rk in RETROFIT_VALUES_EXTRA"
                        :dataKeys="['name', rk]"
                        :labelStyle="{ fill: retrofitStyle[rk].color }"
                      />
                    </template>
                  </Chart>
                </template>
              </Responsive>
            </div>
            <!-- Legend -->
            <div style="display: flex; flex-direction: column" class="q-mr-md">
              <q-space></q-space>
              <span
                style="display: flex"
                class="vertical-middle q-pa-xs"
                v-for="value in RETROFIT_VALUES_EXTRA"
              >
                <svg width="16px" height="16px" class="q-mx-xs">
                  <rect
                    width="16px"
                    height="16px"
                    :fill="retrofitStyle[value].color"
                  ></rect>
                </svg>
                {{ retrofitStyle[value].label }}
                {{
                  retrofitStyle[value].unit
                    ? `(${retrofitStyle[value].unit})`
                    : ""
                }}
              </span>
              <span style="display: flex" class="vertical-middle q-pa-xs"
                ><svg width="16px" height="16px" class="q-mx-xs"></svg>
              </span>
            </div>
          </div>
        </mgl-custom-control>

        <!-- The little gradient legend in the bottom right that shows either social features if selected, or otherwise building heating demand. -->
        <mgl-custom-control
          class="maplibregl-ctrl maplibregl-ctrl-group translucent"
          :position="Position.BOTTOM_RIGHT"
          v-if="!socialFeature"
        >
          <div style="margin: 8px">
            <div style="text-align: right; width: 150px"
              >Building Heating Demand (kWh/m²)</div
            >

            <table align="right">
              <tr
                ><td align="right">{{
                  paintBuildings["fill-extrusion-color"].findLast(() => true)[5]
                }}</td>
                <td align="right" rowspan="8">
                  <div
                    :style="`height:128px;width:16px;background: linear-gradient(0deg,${paintBuildings['fill-extrusion-color'].findLast(() => true)[4]} 0%, ${paintBuildings['fill-extrusion-color'].findLast(() => true)[6]} 100%);`"
                  ></div
                ></td>
              </tr>
              <tr><td>.</td></tr>
              <tr><td>.</td></tr>
              <tr><td>.</td></tr>
              <tr
                ><td align="right">{{
                  paintBuildings["fill-extrusion-color"].findLast(() => true)[3]
                }}</td></tr
              >
            </table>
          </div>
        </mgl-custom-control>

        <mgl-custom-control
          class="maplibregl-ctrl maplibregl-ctrl-group translucent"
          :position="Position.BOTTOM_RIGHT"
          v-if="socialFeature"
        >
          <div style="margin: 8px">
            <div style="text-align: right; width: 150px">{{ socialLabel }}</div>

            <!-- TODO: Apparently this table is wrongly formatted with respect to the tags. -->
            <table align="right">
              <tr
                ><td align="right">{{
                  dataHighApprox?.toLocaleString("en-us", {
                    maximumFractionDigits: 2,
                    useGrouping: false
                  })
                }}</td>
                <td align="right" rowspan="8">
                  <div
                    :style="`height:128px;width:16px;background: linear-gradient(0deg,${socialFeature?.lowColor} 0%,${socialFeature?.midColor ? socialFeature?.midColor + ' 50%, ' : ''} ${socialFeature?.highColor} 100%);`"
                  ></div
                ></td>
              </tr>
              <tr><td>.</td></tr>
              <tr><td>.</td></tr>
              <tr><td>.</td></tr>
              <tr
                ><td align="right">{{
                  dataLowApprox?.toLocaleString("en-us", {
                    maximumFractionDigits: 2,
                    useGrouping: false
                  })
                }}</td></tr
              >
            </table>
          </div>
        </mgl-custom-control>

        <!-- These are the extra tool buttons for box-select and normal select, mostly intended to make the UI work with touch. -->
        <mgl-custom-control :position="Position.TOP_RIGHT">
          <button
            title="Pan and interact"
            class="maplibregl-ctrl-icon"
            :style="{
              color: currentTool === 'general' ? 'deepSkyBlue' : 'grey'
            }"
            @click="currentTool = 'general'"
          >
            <q-icon name="pan_tool_alt" size="sm" />
          </button>
        </mgl-custom-control>

        <mgl-custom-control :position="Position.TOP_RIGHT">
          <button
            title="Select multiple buildings"
            class="maplibregl-ctrl-icon"
            :style="{
              color: currentTool === 'select' ? 'deepSkyBlue' : 'grey'
            }"
            @click="currentTool = 'select'"
          >
            <q-icon name="highlight_alt" size="sm" />
          </button>
        </mgl-custom-control>

        <!-- Tooltip that is used for building retrofit values -->
        <mgl-popup
          v-if="popupShow"
          :close-button="false"
          :coordinates="popupCoordinates"
          :close-on-click="false"
          :close-on-move="false"
          :text="popupText"
        />

        <!-- These are the map layers/sources -->
        <mgl-geo-json-source source-id="buildings" :data="buildings">
          <mgl-fill-extrusion-layer
            layer-id="buildings"
            :paint="paintBuildings"
            @mousemove="hoverBuildingEnter"
            @mouseout="hoverBuildingLeave"
            @click="clickBuilding"
          >
          </mgl-fill-extrusion-layer>
        </mgl-geo-json-source>

        <mgl-geo-json-source
          source-id="geojson"
          :generate-id="true"
          :data="rotterdamUrl"
        >
          <mgl-fill-layer
            layer-id="geojson"
            :paint="{ ...paintSocial, ...paintSocialFill }"
            @mousemove="hoverSquareEnter"
            @mouseout="hoverSquareLeave"
            @click="clickSquare"
          />

          <mgl-line-layer layer-id="select" :paint="paintSocialSelection" />
        </mgl-geo-json-source>

        <mgl-geo-json-source source-id="boundaries" :data="boundaryUrl">
          <mgl-line-layer
            layer-id="boundaries"
            :paint="paintBoundaries"
          ></mgl-line-layer>
        </mgl-geo-json-source>
        <mgl-geo-json-source
          source-id="boundariesLabels"
          :data="boundariesJSON"
        >
          <mgl-symbol-layer
            layer-id="names"
            :layout="{ 'text-field': ['get', 'buurtnaam'] }"
            :paint="{
              'text-color': '#9e0000',
              'text-opacity': 0.75,
              'text-halo-color': 'white',
              'text-halo-width': 1
            }"
          ></mgl-symbol-layer>
        </mgl-geo-json-source>

        <!-- Adds navigation controls to the top right. -->
        <mgl-navigation-control /> </mgl-map
    ></div>
  </div>
</template>

<script setup lang="ts">
import { computed, onMounted, ref, toRaw, watch } from "vue";
import { useWindowSize } from "@vueuse/core";
import { useQuasar } from "quasar";
import { v4 as uuidv4 } from "uuid";

import {
  RetrofitStyle,
  RETROFIT_VALUES,
  RetrofitValues,
  ActiveRetrofitName,
  PassiveRetrofitName,
  ActiveRetrofit,
  RetrofitPackage,
  RETROFIT_VALUES_EXTRA,
  RetrofitResult
} from "@/models/retrofit";
import { BuildingSanityCheck } from "@/models/util";
import { SocialFeature } from "@/models/social";

// Docs: https://indoorequal.github.io/vue-maplibre-gl/
import {
  MglMap,
  MglNavigationControl,
  MglCustomControl,
  MglGeoJsonSource,
  MglFillLayer,
  MglLineLayer,
  MglSymbolLayer,
  MglFillExtrusionLayer,
  MglPopup,
  Position,
  useMap
} from "@indoorequal/vue-maplibre-gl";

// Docs: https://vue3charts.org/
// NOTE: Docs are good, but incomplete. Github repo has more information and examples in issues/code for those unclear use cases.
import {
  Responsive,
  Bar,
  Chart,
  Marker,
  Area,
  Grid,
  Tooltip
} from "vue3-charts";
import Labels from "@/components/LabelsLayer.vue"; // Custom component for labels above the bars.

// Docs: https://turfjs.org/
import { center, featureCollection, isNumber, union } from "@turf/turf";

// Docs: https://pyodide.org/en/stable/usage/index.html
// NOTE: Currently unused, but if you ever need Python in the frontend, this is the way.
import { loadPyodide, PyodideAPI } from "pyodide";

// Docs: https://numpyts.dev/
import * as np from "numpy-ts";

//========================================================================
// SETUP
//========================================================================

// Necessary for maplibre to work properly under Vue3
import workerUrl from "maplibre-gl/dist/maplibre-gl-worker.mjs?worker&url";
import { setWorkerUrl } from "maplibre-gl";
setWorkerUrl(workerUrl);

// Used to dynamically get the window height in components, which is used for the charts.
const { height: windowHeight } = useWindowSize();

// Used to access the maplibre map, for querying and setting feature state.
const mapHolder = useMap();

// Quasar directive, used for accessing loaded plugins, such as notify and dialog.
const $q = useQuasar();

// The pyodide instance.
const pyodideInstance = ref<PyodideAPI>();

// Fetches the user's UUID from cookies, if it exists, with 30 day expiration.
const user_uuid = $q.cookies.useCookie("user", {
  default: () => "",
  expires: "30d"
});

//========================================================================
// CONFIGURATION
//========================================================================

// Local URLs for the social/boundary data.
const rotterdamUrl = "roffa_grid_gwrf_combined_wgs84_fixed.geojson";
const boundaryUrl = "roffa_boundaries_wgs84_geoman_edit.geojson";

// Archetype map, according to retr-pred.
const archetypeMap: Record<number, string> = {
  1: "Detached House",
  2: "Corner House",
  3: "Terraced House",
  4: "Ground Floor Apartment",
  5: "Upstairs Apartment"
};

// Styling and units for the retrofit output values.
const retrofitStyle: RetrofitStyle = {
  ...(Object.fromEntries(
    RETROFIT_VALUES.map(c => [
      c,
      { color: "#000000", label: "Some Retrofit Value" }
    ])
  ) as RetrofitStyle),
  heat: { label: "Heating Demand", color: "#ff4800", unit: "kWh/m²" },
  cool: { label: "Cooling Demand", color: "#0096c7", unit: "kWh/m²" },
  elec: { label: "Electricity Usage", color: "#b1b050", unit: "kWh/m²" },
  gas: { label: "Gas Usage", color: "#389b0a", unit: "kWh/m²" },
  co2: { label: "CO2 Emission", color: "#4f4f4e", unit: "kgCO2/m²" },
  over: { label: "Overheating Hours", color: "#ff7272", unit: "hour" },
  under: { label: "Underheating Hours", color: "#6877ff", unit: "hour" }
};

// The style maplibre uses. Use this tool to modify it conveniently: https://maputnik.github.io/
const style = "minimal.json";

// The starting zoom level.
const defaultZoom = 12;

// Maximum credits that a participant is allowed to spend.
const creditAllowance = 1000;

// Cost map for the retrofits.
const retrofitCostMap: Record<
  ActiveRetrofitName | PassiveRetrofitName,
  number
> = {
  retrofit_no_cooling: 0,
  retrofit_no_heating: 0,
  retrofit_dx_airco: 8,
  retrofit_gas_boiler: 0,
  retrofit_heat_pump: 12,
  retrofit_district_heating: 3,
  shallow: 35,
  deep: 40,
  deep_limited_inf: 45
};

// Sanity checks to perform for the buildings.
const buildingSanityChecks: BuildingSanityCheck[] = [
  {
    violated: (building: any) => building?.total_floor_area > 500,
    message: "Very large total floor area"
  },
  {
    violated: (building: any) => building?.ground_floor_area > 500,
    message: "Very large building footprint"
  },
  {
    violated: (building: any) => building?.pp_ht_floor > 4,
    message: "Floor height is very tall"
  },
  {
    violated: (building: any) => building?.pp_ht_floor < 2,
    message: "Floor height is very short"
  },
  {
    violated: (building: any) => building?.compact_ratio > 5,
    message: "Very high compactness ratio"
  },
  {
    violated: (building: any) =>
      building?.archetype == 1 && building?.adiab_wall_area > 0,
    message: "Detached building with adiabatic walls"
  }
];

// The passive retrofit packages (reactive).
// TODO: doesn't really need to be reactive... Turn into const at some point.
const retrofits = ref<RetrofitPackage[]>([
  {
    label: "None",
    value: { name: null, values: {} }
  },
  {
    label: "Shallow",
    value: {
      name: "shallow",
      values: {
        wall: 3.9,
        roof: 4.2,
        floor: 3.1,
        window: 2
      }
    }
  },
  // {
  //   label: "Deep",
  //   value: {
  //     name: "deep",
  //     values: {
  //       wall: 6.2,
  //       roof: 8.3,
  //       floor: 5.7,
  //       window: 3
  //     }
  //   }
  // },
  {
    label: "Deep",
    value: {
      name: "deep_limited_inf",
      values: {
        wall: 6.2,
        roof: 8.3,
        floor: 5.7,
        window: 3,
        inf_rate: 0.0004
      }
    }
  }
]);

// The active cooling and heating retrofit packages (reactive).
// NOTE: These are reactive due to some strange issue with selecting a default value if they were consts.
//       Should probably investigate at some point...
const activeCoolingRetrofits = ref<ActiveRetrofit[]>([
  {
    label: "None",
    value: { name: "retrofit_no_cooling", retro_type: "cooling" }
  },
  {
    label: "Air Conditioning",
    value: {
      name: "retrofit_dx_airco",
      retro_type: "cooling",
      params: { dx_cop: 4 }
    }
  }
]);
const activeHeatingRetrofits = ref<ActiveRetrofit[]>([
  {
    label: "None",
    value: { name: "retrofit_no_heating", retro_type: "heating" }
  },
  {
    label: "Gas Boiler",
    value: {
      name: "retrofit_gas_boiler",
      retro_type: "heating",
      params: { boiler_eff: 0.95 }
    }
  },
  {
    label: "Heat Pump",
    value: {
      name: "retrofit_heat_pump",
      retro_type: "heating",
      params: { hp_cop: 5 }
    }
  }
  // {
  //   label: "District Heating",
  //   value: { name: "retrofit_district_heating", retro_type: "heating" }
  // }
]);

// The default active retrofits. The selected default gets a (Default) label behind it in the UI.
const defaultCoolingRetrofitIndex = activeCoolingRetrofits.value.findIndex(
  r => r.value.name === "retrofit_no_cooling"
);
const defaultHeatingRetrofitIndex = activeHeatingRetrofits.value.findIndex(
  r => r.value.name === "retrofit_gas_boiler"
);

// All the social features to show.
const socialFeaturesUsage: SocialFeature[] = [
  {
    label: "Average Gas Usage (m³/year)",
    value: {
      name: "avg_gas_consumption_mu",
      lowColor: "#edf941",
      midColor: "#ff5e00",
      highColor: "#da0000"
    }
  },
  {
    label: "Average Electricity Usage (kWh/year)",
    value: {
      name: "avg_electricity_consumption_mu",
      lowColor: "#fcfdff",
      midColor: "#3b9dee",
      highColor: "#001953"
    }
  }
];

const socialFeaturesTenure: SocialFeature[] = [
  {
    label: "Rental (%)",
    value: {
      name: "pct_rental_dwellings_mu",
      lowColor: "#fcfdff",
      highColor: "#3c0096"
    }
  },
  {
    label: "Social Rent (% of Rental)",
    value: {
      name: "pct_social_rent_mu",
      lowColor: "#fcfdff",
      midColor: "#ff8a30",
      highColor: "#832700"
    }
  },
  {
    label: "Home Owner (%)",
    value: {
      name: "pct_owner_occupied_dwellings_mu",
      lowColor: "#fcfdff",
      midColor: "#c44e99",
      highColor: "#a6034f"
    }
  }
];

const socialFeaturesFinancial: SocialFeature[] = [
  {
    label: "Income Band",
    value: {
      name: "income_band",
      lowColor: "#0c153e",
      midColor: "#696c51",
      highColor: "#fed401"
    }
  },
  {
    label: "Social Benefits (%)",
    value: {
      name: "pct_on_benefits_mu",
      lowColor: "#100e2d",
      highColor: "#29ffb8"
    }
  }
];

const socialFeaturesHousehold: SocialFeature[] = [
  {
    label: "Apartment Density (%)",
    value: {
      name: "pct_multi_family_dwellings_mu",
      lowColor: "#cfa8ff",
      midColor: "#431ea1",
      highColor: "#1a0e36"
    }
  },
  {
    label: "Average Household Size (Count)",
    value: {
      name: "avg_household_size_mu",
      lowColor: "#f7f7f3",
      midColor: "#5e9dbd",
      highColor: "#0a3972"
    }
  }
];

const socialFeaturesDemographic: SocialFeature[] = [
  {
    label: "Working Age (%)",
    value: {
      name: "pct_age_25_65_mu",
      lowColor: "#fcfdff",
      midColor: "#6ab663",
      highColor: "#063501"
    }
  },

  {
    label: "Elderly (%)",
    value: {
      name: "pct_age_65_plus_mu",
      lowColor: "#f2ff7d",
      midColor: "#1696a9",
      highColor: "#0834ba"
    }
  }
] as const;

// The styling to use for the maplibre features. See: https://maplibre.org/maplibre-style-spec/layers/
// NOTE: if you make mistakes in any of the property names, the entire style will break and no features will be shown that use it,
//       so beware of the proper attribute names for a particular layer type, or whether that layer defines that attribute at all.
//       For instance, a fill layer does not define 'line-width'.
const paintSocial = {
  "fill-outline-color": [
    "case",
    ["boolean", ["feature-state", "selected"], false],
    "#ff0000ff",
    "#a09c9c45"
  ],
  "fill-opacity": [
    "case",
    ["boolean", ["feature-state", "hover"], false],
    1,
    0.75
  ],
  "fill-color": "#7f837f94"
};

const paintBoundaries = {
  "line-color": "#fc0000",
  "line-layer-opacity": 0.5,
  "line-width": 2
};

const paintSocialSelection = {
  "line-color": [
    "case",
    ["boolean", ["feature-state", "hover"], false],
    "#fc0000",
    ["boolean", ["feature-state", "retrofit"], false],
    "#249ef6",
    "#fc0000"
  ],
  "line-opacity": [
    "case",
    ["boolean", ["feature-state", "retrofit"], false],
    0.8,
    ["boolean", ["feature-state", "selected"], false],
    0.5,
    ["boolean", ["feature-state", "hover"], false],
    0.2,
    0
  ],
  "line-width": [
    "case",
    ["boolean", ["feature-state", "retrofit"], false],
    3,
    ["boolean", ["feature-state", "selected"], false],
    4,
    2
  ]
};

const paintBuildings = ref({
  "fill-extrusion-color": [
    "case",
    ["boolean", ["feature-state", "highlight"], false],
    "#ff0000",
    [
      "all",
      ["boolean", ["feature-state", "click"], false],
      ["boolean", ["feature-state", "retrofit"], false]
    ],
    "#26ea8e",
    ["boolean", ["feature-state", "click"], false],
    "#f8ff2d",
    ["boolean", ["feature-state", "retrofit"], false],
    "#3b77af",

    ["boolean", ["feature-state", "hover"], false],
    "#9c9c9c",
    [
      "interpolate",
      ["linear"],
      ["get", "init_heat"], // Numerical GeoJSON property
      0,
      "#31ff49",
      400,
      "#ff6200"
    ]
  ]
});

//========================================================================
// REACTIVITY - VARIABLES
//========================================================================

// This stores the building features. To access the properties of the features conveniently per building ID, use
// the computed 'buildingProperties', which uses integer building ID keys like the backend does.
const buildings = ref<{ [key: string]: object }>({});

// The currently selected cooling/heating retrofit.
const coolingRetrofit = ref<ActiveRetrofit>(
  activeCoolingRetrofits.value[defaultCoolingRetrofitIndex]?.value
);
const heatingRetrofit = ref<ActiveRetrofit>(
  activeHeatingRetrofits.value[defaultHeatingRetrofitIndex]?.value
);

// The currently selected passive retrofit.
const passiveRetrofit = ref<RetrofitPackage>(retrofits.value[0]?.value);

// Refs for the expansion menus in the side panel.
const showSocialFeatures = ref<boolean>(false);
const showComputedFeatures = ref<boolean>(false);

// The currently selected tool.
const currentTool = ref<"general" | "select">("general");

// Selection refs.
// NOTE: To support selecting multiple squares, you will have to change this to a list and adapt the other methods that use it.
const selectedSquareId = ref<number>();
const selectedBuildingIds = ref<number[]>([]);
const buildingIdToVisualize = ref<number>(); // The building whose chip is highlighted and 3D visualizatio is retrieved.

// Refs for the loaded JSON data.
const boundariesJSON = ref<object>({ data: {} });
const socialJSON = ref<object>();

// Refs for the tooltip popup that shows building retrofits.
const popupCoordinates = ref<[number, number]>([0, 0]);
const popupShow = ref(false);
const popupText = ref("");

// The currently selected social feature to visualize.
const socialFeature = ref<SocialFeature["value"]>();

// All the buildings that have been retrofitted so far for this user.
const retrofittedBuildings = ref<{ [key: string]: object }>({});

//========================================================================
// REACTIVITY - COMPUTED
//========================================================================

// A convenient way to access building feature properties. See backend for which properties are injected into the features.
const buildingProperties = computed(
  () =>
    new Map<number, object>(
      buildings.value?.features?.map(b => [parseInt(b["id"]), b.properties]) ??
        []
    )
);

// Get the remaining spendable credits based on current retrofit costs and the max allowance.
const credits = computed<number>(() => {
  let acc = 0;
  for (const building of Object.values(retrofittedBuildings.value)) {
    acc += buildingRetrofitCost(building);
  }
  return creditAllowance - acc;
});

// Gets the retrofit cost of the currently selected buildings and options.
const retrofitCost = computed<number>(() => {
  let cost = 0;
  const modRetro = selectedBuildingIds.value.filter(
    id => id in retrofittedBuildings.value
  );
  const newRetro = selectedBuildingIds.value.filter(
    id => !(id in retrofittedBuildings.value)
  );

  const newRetroCost = ((retrofitCostMap?.[coolingRetrofit.value.name] ?? 0) +
    (retrofitCostMap?.[heatingRetrofit.value.name] ?? 0) +
    (retrofitCostMap?.[passiveRetrofit.value.name] ?? 0)) as number;

  cost += (newRetro.length + modRetro.length) * newRetroCost;

  modRetro.forEach(
    mr => (cost -= buildingRetrofitCost(retrofittedBuildings.value[mr]))
  );

  return cost;
});

// Gets the current social label. This contrived piece of code is needed, because Quasar/Vue tend to hide the item label from
// the publically accessible fields of a ref. Note that you would need to add new social categories manually here.
// TODO: Investigate a better solution.
const socialLabel = computed(
  () =>
    [
      ...socialFeaturesDemographic,
      ...socialFeaturesFinancial,
      ...socialFeaturesHousehold,
      ...socialFeaturesTenure,
      ...socialFeaturesUsage
    ].find(s => s.value.name == socialFeature.value?.name)?.label
);

// Values of all the squares of the currently selected social feature.
const socialValues = computed(() => {
  if (socialFeature.value) {
    return socialJSON.value.features
      .map(f => f.properties[socialFeature.value?.name])
      .filter(v => v != null && v > 0);
  } else {
    return [];
  }
});

// A histogram computed from the above values. The first bin edge is included by duplicating the bin, to achieve a better
// visualization that includes the zero bar. This is needed because the charting library does not have
// support for histograms at all, so it is approximated with an area chart instead. It's an example of the fence-post problem.
const hist = computed(() => {
  const arr = np.array(socialValues.value);
  const un = np.unique(arr);
  const bins = un.size > 15 ? 10 : un.size - 2;
  const [counts, binEdges] = np.histogram(np.array(socialValues.value), bins);

  const edges = binEdges.toArray();
  const carr = counts.toArray();
  const ret = [carr[0], ...carr].map((c, i) => {
    return { x: Math.round(edges[i]), y: c };
  });
  return ret;
});

// Highest and lowest values of the computed histogram.
const dataHighHist = computed(
  () => hist.value?.[hist.value?.length - 1]["x"] ?? 0
);
const dataLowHist = computed(() => hist.value?.[0]["x"] ?? 0);

// Approximately highest and lowest values in the data. This is to avoid outliers from skewing the visuals too much.
const dataHighApprox = computed(() =>
  np.percentile(np.array(socialValues.value), 99.99)
);
const dataLowApprox = computed(() =>
  np.percentile(np.array(socialValues.value), 0.01)
);

// Derives a layer styling for the social features layer from the currently selected feature using gradients,
// based on the colors specified for the feature.
const paintSocialFill = computed(() => {
  if (socialFeature.value) {
    return {
      "fill-color": [
        "interpolate",
        ["linear"],
        ["get", socialFeature.value?.name], // Numerical GeoJSON property
        dataLowApprox.value,
        socialFeature.value?.lowColor,
        ...(socialFeature.value?.midColor
          ? [
              np.percentile(np.array(socialValues.value), 50),
              socialFeature.value?.midColor
            ]
          : []),
        dataHighApprox.value,
        socialFeature.value?.highColor
      ]
    };
  } else {
    return {};
  }
});

// The feature value of the square that is currently selected. It is found from the source features of the maplibre map, but
// in theory you can also just find it in the 'socialJSON'.
const selectedSquareFeatureValue = computed(() => {
  if (socialFeature.value && selectedSquareId.value) {
    return (
      mapHolder?.map
        ?.querySourceFeatures("geojson")
        .find(f => f.id == selectedSquareId.value)?.properties[
        socialFeature.value?.name
      ] ?? undefined
    );
  } else {
    return undefined;
  }
});

// The initial retrofit values (the left part of the graph). It distinguishes between selected buildings and all buildings (in a square).
// TODO: Some nasty code duplication here. One way to solve it is by using a composable: a function that returns a computed function
//       with "init_" or "pred_" passed into it.
const beforeRetrofitData = computed<RetrofitResult>(() => {
  return {
    name: "Before",
    selected: Object.fromEntries(
      [...RETROFIT_VALUES, ...RETROFIT_VALUES_EXTRA].map(attr => [
        attr,
        getDenormalizedRetrofitValue(selectedBuildingIds.value, `init_${attr}`)
      ])
    ) as RetrofitValues,
    total: Object.fromEntries(
      [...RETROFIT_VALUES, ...RETROFIT_VALUES_EXTRA].map(attr => [
        attr,
        getDenormalizedRetrofitValue(
          buildingProperties.value.keys(),
          `init_${attr}`
        )
      ])
    ) as RetrofitValues
  };
});

// The predicted retrofit values (the left part of the graph). It distinguishes between selected buildings and all buildings (in a square).
const afterRetrofitData = computed<RetrofitResult>(() => {
  return {
    name: "After",
    selected: Object.fromEntries(
      [...RETROFIT_VALUES, ...RETROFIT_VALUES_EXTRA].map(attr => [
        attr,
        getDenormalizedRetrofitValue(selectedBuildingIds.value, `pred_${attr}`)
      ])
    ) as RetrofitValues,
    total: Object.fromEntries(
      [...RETROFIT_VALUES, ...RETROFIT_VALUES_EXTRA].map(attr => [
        attr,
        getDenormalizedRetrofitValue(
          buildingProperties.value.keys(),
          `pred_${attr}`
        )
      ])
    ) as RetrofitValues
  };
});

// Used for limiting the left retrofit chart, that shows the values specified in `RETROFIT_VALUES`.
const maxRetroValue = computed(() =>
  Math.max(
    ...RETROFIT_VALUES.map(r => beforeRetrofitData.value.selected[r]),
    ...RETROFIT_VALUES.map(r => afterRetrofitData.value.selected[r])
  )
);

// Used for limiting the right retrofit chart, that shows the values specified in `RETROFIT_VALUES_EXTRA` (overheating/underheating).
const maxRetroValueExtra = computed(() =>
  Math.max(
    ...RETROFIT_VALUES_EXTRA.map(r => beforeRetrofitData.value.selected[r]),
    ...RETROFIT_VALUES_EXTRA.map(r => afterRetrofitData.value.selected[r])
  )
);

//========================================================================
// REACTIVITY - WATCHERS
//========================================================================

// Needed to make tool switching work. There is probably a better way to do it, such as a click event from the tool buttons.
watch(currentTool, async newTool => {
  switch (newTool) {
    case "general":
      mapHolder?.map?.dragPan.enable();
      mapHolder?.map?.getCanvas().style.setProperty("cursor", "");
      break;
    case "select":
      mapHolder?.map?.dragPan.disable();
      mapHolder?.map?.getCanvas().style.setProperty("cursor", "crosshair");
      break;
  }
});

// Automatically disables social feature visualization upon collapsing the panel.
watch(showSocialFeatures, async newVal => {
  if (!newVal) {
    socialFeature.value = undefined;
  }
});

// Automatically expands the building computation panel upon selecting a building.
watch(selectedBuildingIds.value, newVal => {
  if (newVal) {
    showComputedFeatures.value = true;
  }
});

//========================================================================
// NONREACTIVE STATE
//========================================================================
// NOTE: There was no good reason to make these reactive, but you can always turn them into refs if needed.
let hoveredSquareId: number | undefined = undefined;
let hoveredBuildingId: number | undefined = undefined;
let popupTimeout: number = 0;
let activeTouchId = null;

//========================================================================
// FUNCTIONS
//========================================================================

// Get the retrofit cost for a single building, given its GeoJSON feature.
const buildingRetrofitCost = function (building: object): number {
  let cost = 0;
  if (building.retrofit.passive.name) {
    cost += retrofitCostMap?.[building.retrofit.passive.name] ?? 0;
  }
  for (const act of building.retrofit?.active ?? []) {
    cost += retrofitCostMap?.[act.name] ?? 0;
  }
  return cost;
};

// Display a message at the top right, with a given color.
function message(str: string, color = "purple") {
  $q.notify({
    message: str,
    color: color,
    position: "top-right"
  });
}

// True while a predict or reset request is in flight. Disables the Apply and Reset buttons.
const busy = ref(false);

// Performs a backend request. Checks `res.ok` and returns the parsed body (the API returns JSON-encoded strings
// for GeoJSON, which are parsed here as well). On failure, a notification with the status is shown and `ok` is false.
// NOTE: A successful body can itself be `null` (e.g. `/api/reset/`), so success is reported via `ok`, not via the data.
async function apiRequest(
  url: string,
  init: RequestInit,
  what: string
): Promise<{ ok: true; data: any } | { ok: false }> {
  try {
    const res = await fetch(url, init);
    if (!res.ok) {
      let detail = res.statusText;
      try {
        const body = await res.json();
        const d = body?.detail ?? body;
        detail = typeof d === "string" ? d : JSON.stringify(d);
      } catch (parseErr) {
        // The error body is not JSON, keep the status text.
        console.error("Could not parse error response body", parseErr);
      }
      throw new Error(`${res.status} ${detail}`.slice(0, 300));
    }
    const data = await res.json();
    return { ok: true, data: typeof data === "string" ? JSON.parse(data) : data };
  } catch (err) {
    console.error(`${what} failed`, err);
    message(
      `${what} failed: ${err instanceof Error ? err.message : err}`,
      "negative"
    );
    return { ok: false };
  }
}

// Event handler for clicking a building. If CTRL or Command is held, you can select multiple buildings, otherwise a single building is selected.
// If no building was clicked, the building are deselected.
async function clickBuilding(e) {
  if (e.originalEvent.ctrlKey || e.originalEvent.metaKey) {
    if (!selectedBuildingIds.value.includes(e.features[0].id)) {
      selectBuildings([...selectedBuildingIds.value, e.features[0].id]);
    } else {
      selectBuildings(
        selectedBuildingIds.value.filter(id => id != e.features[0].id)
      );
    }
  } else {
    selectBuildings([e.features[0].id]);
  }
  e.preventDefault();
}

// Main method for selecting AND deselecting buildings. Buildings are deselected by passing an empty list.
async function selectBuildings(buildingIds: number[]) {
  // First reset the selection feature state of the previously selected buildings.
  for (const oldSelectedBuildingId of selectedBuildingIds.value.splice(
    0,
    selectedBuildingIds.value.length
  )) {
    mapHolder?.map?.setFeatureState(
      { source: "buildings", id: oldSelectedBuildingId },
      { click: false }
    );
  }

  // Now add the selection feature state for the new buildings.
  for (const newSelectedBuildingId of buildingIds) {
    selectedBuildingIds.value.push(newSelectedBuildingId);

    mapHolder?.map?.setFeatureState(
      { source: "buildings", id: newSelectedBuildingId },
      { click: true }
    );
  }

  // Go through the sanity checks and fire them as needed.
  buildingSanityChecks.forEach(check => {
    selectedBuildingIds.value.forEach(buildingId => {
      if (check.violated(buildingProperties.value.get(buildingId))) {
        message(
          `Sanity check failed for building '${buildingId}': ${check.message}, this may affect predictions.`,
          "orange"
        );
        highlightBuilding(buildingId, 3000);
      }
    });
  });

  // Pick the first building as the building to highlight in the computation panel. This building will have its 3D visualization retrieved if available.
  buildingIdToVisualize.value = selectedBuildingIds.value[0];
}

// Briefly highlight a building, used for locating it.
function highlightBuilding(building: number, duration: number = 1000) {
  setTimeout(() => {
    mapHolder?.map?.setFeatureState(
      { source: "buildings", id: building },
      { highlight: false }
    );
  }, duration);
  mapHolder?.map?.setFeatureState(
    { source: "buildings", id: building },
    { highlight: true }
  );
}

// Event handler for the "Reset All Retrofits" button.
async function reset() {
  // Show a dialog.
  $q.dialog({
    message: "Are you sure you want to reset all retrofits?",
    ok: "Proceed",
    cancel: true
  }).onOk(async () => {
    if (busy.value) return;
    busy.value = true;
    try {
      // Trigger reset API endpoint for the user.
      const res = await apiRequest(
        `api/reset/?user_id=${user_uuid.value}`,
        {
          method: "GET",
          headers: {
            "Content-Type": "application/json"
          }
        },
        "Reset"
      );
      if (!res.ok) return;

      // Remove all retrofit feature highlights for the buildings that were retrofitted.
      for (const [building_id, building] of Object.entries(
        retrofittedBuildings.value
      )) {
        mapHolder?.map?.setFeatureState(
          { source: "buildings", id: parseInt(building_id) },
          { retrofit: false }
        );
      }

      // Just to be sure, reset retrofit feature state for all squares.
      mapHolder?.map?.querySourceFeatures("geojson").forEach(f => {
        mapHolder?.map?.setFeatureState(
          { source: "geojson", id: f.id },
          { retrofit: false }
        );
      });

      // Reset the reactive state.
      retrofittedBuildings.value = {};

      // Reload the buildings for the selected square.
      if (selectedSquareId.value != undefined) {
        await loadBuildings(selectedSquareId.value);
      }

      message("All retrofits have been reset!", "grey");
    } finally {
      busy.value = false;
    }
  });
}

// Event handler for the "Apply Retrofit" button.
async function predict() {
  // Only do something if we have buildings selected.
  if (busy.value) return;
  if (selectedBuildingIds.value.length) {
    // Do not proceed if the cost exceeds the available credits.
    if (credits.value - retrofitCost.value < 0) {
      message(`Current retrofit plan exceeds credit limit!`, "orange");
      return;
    }

    // Snapshot the selection, so that changes while the request is in flight do not affect this request.
    const ids = [...selectedBuildingIds.value];
    const square = selectedSquareId.value;

    busy.value = true;
    try {
      // If we do not deviate from the defaults, mention this to the user.
      if (
        passiveRetrofit.value.name === null &&
        coolingRetrofit.value.name ===
          activeCoolingRetrofits.value[defaultCoolingRetrofitIndex]?.value.name &&
        heatingRetrofit.value.name ===
          activeHeatingRetrofits.value[defaultHeatingRetrofitIndex]?.value.name
      ) {
        message(
          `Default retrofits selected, resetting retrofits for buildings: ${ids}`,
          "grey"
        );
      } else {
        message(
          `Computing retrofit impact for buildings: ${ids}`
        );
      }

      // Request prediction. See backend for the Pydantic models used.
      const result = await apiRequest(
        `api/predict/?user_id=${user_uuid.value}`,
        {
          method: "POST",
          body: JSON.stringify({
            buildings: ids,
            r_package: passiveRetrofit.value,
            r_active: [coolingRetrofit.value, heatingRetrofit.value].filter(
              r =>
                // NOTE: The API backend passes this as a no-op to the prediction backend, if it is not sent.
                r?.name !=
                  activeHeatingRetrofits.value[defaultHeatingRetrofitIndex]?.value
                    .name &&
                r?.name !=
                  activeCoolingRetrofits.value[defaultCoolingRetrofitIndex]?.value
                    .name
            ),
            square_id: square // This is simply for some rudimentary backtracking of which square a retrofitted building is in.
          }),
          headers: {
            "Content-Type": "application/json"
          }
        },
        "Retrofit computation"
      );
      if (!result.ok) return;
      const json = result.data;

      // Update the retrofitted buildings ref. A bit crude.
      for (const buildingId of ids) {
        const prediction = json[buildingId];

        if (
          buildingId in retrofittedBuildings.value &&
          !("retrofit" in prediction)
        ) {
          delete retrofittedBuildings.value[buildingId.toString()];
          mapHolder?.map?.setFeatureState(
            { source: "buildings", id: buildingId },
            { retrofit: false }
          );
        } else if ("retrofit" in prediction) {
          retrofittedBuildings.value[buildingId.toString()] = prediction;
          mapHolder?.map?.setFeatureState(
            { source: "buildings", id: buildingId },
            { retrofit: true }
          );
        }
      }
      console.log("Prediction Results", json);

      // Reload buildings for the square the request was made for, unless the user has moved on to another square.
      if (square != undefined && square === selectedSquareId.value) {
        await loadBuildings(square);
      }
      message(`Computation successfully finished for: ${ids}`, "green");
    } finally {
      busy.value = false;
    }
  } else {
    message(`Please select at least one building!`, "orange");
  }
}

// Event handler for when the mouse enters a building feature. Most of the code is for handling the tooltip...
function hoverBuildingEnter(e) {
  if (e.features.length > 0) {
    if (hoveredBuildingId) {
      mapHolder?.map?.setFeatureState(
        { source: "buildings", id: hoveredBuildingId },
        { hover: false }
      );
      popupShow.value = false;
      clearTimeout(popupTimeout);
    }
    hoveredBuildingId = e.features[0].id;

    mapHolder?.map?.setFeatureState(
      { source: "buildings", id: hoveredBuildingId },
      { hover: true }
    );

    popupCoordinates.value = e.lngLat;
    if (e.features[0].properties.has_retrofit) {
      clearTimeout(popupTimeout);
      const retrofit_details = JSON.parse(
        e.features[0].properties.retrofit_details
      );
      const passive_retrofit = retrofit_details.passive ?? { name: "none" };
      const active_retrofits = retrofit_details.active;

      popupText.value = `Retrofit Details | Passive: ${passive_retrofit?.name} | Active: ${active_retrofits?.length > 0 ? active_retrofits.map(r => r?.name).join(", ") : "none"} |`;
      popupTimeout = setTimeout(() => {
        if (hoveredBuildingId) {
          popupShow.value = true;
        }
      }, 500);
    }
  }
}

// Event handler for when the mouse leaves a building feature.
function hoverBuildingLeave(e) {
  if (hoveredBuildingId) {
    mapHolder?.map?.setFeatureState(
      { source: "buildings", id: hoveredBuildingId },
      { hover: false }
    );
  }
  hoveredBuildingId = undefined;
  popupShow.value = false;
  clearTimeout(popupTimeout);
}

// Event handler for when the mouse enters a social feature square.
function hoverSquareEnter(e) {
  if (e.features.length > 0) {
    if (hoveredSquareId) {
      mapHolder?.map?.getCanvas().style.setProperty("cursor", "pointer");
      mapHolder?.map?.setFeatureState(
        { source: "geojson", id: hoveredSquareId },
        { hover: false }
      );
    }

    // If the square is already selected and we are close enough, don't highlight it.
    if (
      selectedSquareId.value === e.features[0].id &&
      mapHolder.map.getZoom() > 17
    )
      return;

    hoveredSquareId = e.features[0].id;
    mapHolder?.map?.setFeatureState(
      { source: "geojson", id: hoveredSquareId },
      { hover: true }
    );
  }
}

// Event handler for when the mouse leaves a social feature square.
function hoverSquareLeave(e) {
  if (hoveredSquareId) {
    mapHolder?.map?.getCanvas().style.setProperty("cursor", "");
    mapHolder?.map?.setFeatureState(
      { source: "geojson", id: hoveredSquareId },
      { hover: false }
    );
  }
  hoveredSquareId = undefined;
}

// Event handler for when the user zooms the map. It makes the squares fade as the map is more zoomed in, so that the buildings become more visible.
function fadeSquare(e) {
  mapHolder?.map?.setPaintProperty(
    "geojson",
    "fill-layer-opacity",
    (0.9 * Math.pow(defaultZoom, 4)) / Math.pow(mapHolder.map.getZoom(), 4)
  );
}

// Gets a total value that is divided by the total area of all the selected buildings.
// TODO: `attribute` should probably be of type `RETROFIT_VALUES | RETROFIT_VALUES_EXTRA`
const getDenormalizedRetrofitValue = function (
  iterable: IteratorObject<number> | number[],
  attribute: string
): number {
  const numer = np.nansum(
    np.array(
      iterable
        .map(id => buildingProperties.value.get(id))
        .map(b => (b?.[attribute] ?? 0) * (b?.total_floor_area ?? 0))
    ) ?? 0
  );
  const denom = np.nansum(
    np.array(
      iterable
        .map(id => buildingProperties.value.get(id))
        .map(b => b?.total_floor_area ?? 0)
    ) ?? 0
  );
  return numer / denom;
};

// Loads the buildings given a square ID.
// TODO: Probably we can circumvent recombining the squares by just querying `socialJSON`.
// Returns false if the request failed (a notification has been shown). Responses that are not for the latest request are ignored.
let buildingsRequestId = 0;
async function loadBuildings(squareId: number): Promise<boolean> {
  const requestId = ++buildingsRequestId;
  // NOTE: Maplibre cuts polygons up when zooming in, which is why we have to do this annoying dance of
  //       recombining them based on the clicked id.
  const matchingFragments = mapHolder?.map?.querySourceFeatures("geojson", {
    sourceLayer: "geojson",
    filter: ["==", ["id"], squareId]
  });
  const combined = union(
    featureCollection([...matchingFragments, ...matchingFragments])
  );
  const square = combined.geometry.coordinates[0];

  // Zoom in on and pan to the square.
  mapHolder?.map?.flyTo({
    center: center(combined).geometry.coordinates,
    zoom: 18
  });

  // NOTE: This is for when we actually will use a backend.
  const fetched = await apiRequest(
    `api/buildings/?user_id=${user_uuid.value}`,
    {
      method: "POST",
      body: JSON.stringify({ coordinates: square, square_id: squareId }),
      headers: {
        "Content-Type": "application/json"
      }
    },
    "Loading buildings"
  );

  // A newer request was started in the meantime: drop this response.
  if (requestId !== buildingsRequestId) return true;
  if (!fetched.ok) return false;

  // NOTE: This is for github demo-ing purposes.
  //       It is an example of using pyodide.

  // const str = JSON.stringify({ coordinates: square });
  // const value = await pyodideInstance.value?.runPythonAsync(`
  //   square = json.loads('${str}')
  //   indices = gdf.sindex.query(convex_hull(Polygon(square["coordinates"])), predicate="intersects")
  //   intersected: gpd.GeoDataFrame = gdf.iloc[indices]
  //   intersected.to_json()
  // `);
  // const parsed = JSON.parse(value);
  // buildings.value = parsed;

  buildings.value = fetched.data;
  console.log("Fetched Buildings", buildings.value);

  // TODO: Probably there is a much nicer way to ensure proper building feature highlight-management, e.g. via watchers.
  buildings.value.features.forEach(building => {
    if (building.properties.has_retrofit) {
      mapHolder?.map?.setFeatureState(
        { source: "buildings", id: parseInt(building.id) },
        { retrofit: true }
      );
      mapHolder?.map?.setFeatureState(
        { source: "geojson", id: squareId },
        { retrofit: true }
      );
    }
  });
  return true;
}

// Click event handler for clicking a square.
async function clickSquare(e) {
  if (e._defaultPrevented) return;

  if (e.features) {
    // Don't click the square if it is already selected and we are zoomed in far enough.
    // This prevents annoying jumping around when clicking buildings.
    if (
      selectedSquareId.value === e.features[0].id &&
      mapHolder.map.getZoom() > 17
    )
      return;

    const previousSquareId = selectedSquareId.value;
    if (selectedSquareId.value) {
      mapHolder?.map?.setFeatureState(
        { source: "geojson", id: selectedSquareId.value },
        { selected: false }
      );
    }
    selectedSquareId.value = e.features[0].id;
    selectBuildings([]);
    mapHolder?.map?.setFeatureState(
      { source: "geojson", id: selectedSquareId.value },
      { selected: true }
    );

    // If loading fails, roll back to the previous square, which still has its buildings displayed.
    const newSquareId = selectedSquareId.value;
    if (!(await loadBuildings(newSquareId))) {
      mapHolder?.map?.setFeatureState(
        { source: "geojson", id: newSquareId },
        { selected: false }
      );
      if (previousSquareId != undefined) {
        mapHolder?.map?.setFeatureState(
          { source: "geojson", id: previousSquareId },
          { selected: true }
        );
      }
      selectedSquareId.value = previousSquareId;
    }
  }
}

//=================================================================================
// APP INITIALIZATION CODE
//=================================================================================

// AI GENERATED H4X TO MAKE BOX SELECTION WORK WITH TOUCH
const createMouseEvent = (type, touch) =>
  new MouseEvent(type, {
    bubbles: true,
    cancelable: true,
    view: window,
    button: 0,
    buttons: type === "mouseup" ? 0 : 1,
    clientX: touch.clientX,
    clientY: touch.clientY,
    shiftKey: true
  });

const handleMouseDownCapture = e => {
  if (e.button !== 0 || e.shiftKey) return;

  Object.defineProperty(e, "shiftKey", {
    get: () => currentTool.value == "select"
  });
};

const mapEvents = {
  touchstart: "mousedown",
  touchmove: "mousemove",
  touchend: "mouseup"
};

const handleTouch = e => {
  if (currentTool.value != "select" || e.touches.length > 1) return;
  e.preventDefault();
  e.stopImmediatePropagation();

  const touch = e.changedTouches[0];
  e.target.dispatchEvent(
    new MouseEvent(mapEvents[e.type], {
      bubbles: true,
      clientX: touch.clientX,
      clientY: touch.clientY,
      shiftKey: true
    })
  );
};

// Do things here that require maplibre to be fully loaded.
// Placed here due to its relatedness to onMounted and initialization.
watch(
  () => mapHolder.isLoaded,
  async isLoaded => {
    if (!isLoaded || !mapHolder.map) return;

    const rawMap = toRaw(mapHolder.map);
    rawMap.boxZoom.enable();

    const container = rawMap.getCanvasContainer();

    // Desktop mouse
    container.addEventListener("mousedown", handleMouseDownCapture, true);

    Object.keys(mapEvents).forEach(type =>
      container.addEventListener(type, handleTouch, {
        capture: true,
        passive: false
      })
    );

    // Keep track of retroed buildings so far.
    const retrofits = await apiRequest(
      `api/retrofits/?user_id=${user_uuid.value}`,
      {
        method: "GET",
        headers: {
          "Content-Type": "application/json"
        }
      },
      "Loading retrofits"
    );
    retrofittedBuildings.value = (retrofits.ok && retrofits.data) || {};

    // Mark the squares that have retrofitted buildings.
    Object.values(retrofittedBuildings.value).forEach(building => {
      if (building.square_id != undefined) {
        mapHolder?.map?.setFeatureState(
          { source: "geojson", id: building.square_id },
          { retrofit: true }
        );
      }
    });

    console.log("Retrofitted Buildings", retrofittedBuildings.value);

    // The trick that allows the box zoom handler to select buildings.
    mapHolder.map.boxZoom._boxZoomEnd = (mapInstance, p0, p1) => {
      const features = mapInstance.queryRenderedFeatures(
        [
          [Math.min(p0.x, p1.x), Math.min(p0.y, p1.y)],
          [Math.max(p0.x, p1.x), Math.max(p0.y, p1.y)]
        ],
        { layers: ["buildings"] }
      );
      const ids: number[] = [
        ...new Set(features.map(feature => feature.id).filter(id => id != null))
      ];

      selectBuildings(ids);
    };
  },
  { immediate: true }
);

onMounted(async () => {
  if (user_uuid.value === "") {
    user_uuid.value = uuidv4();
  }

  const bdata = await (await fetch(boundaryUrl)).json();
  boundariesJSON.value = {
    type: "FeatureCollection",
    features: bdata.features.map(feature => {
      const point = center(feature);
      point.properties = { ...feature.properties };
      return point;
    })
  };

  socialJSON.value = await (await fetch(rotterdamUrl)).json();

  // NOTE: This is code to load pyodide.
  //       In case you want to use it. It supports geopandas among other things.

  // const pyodide = await loadPyodide({
  //   indexURL: "https://cdn.jsdelivr.net/pyodide/v314.0.7/full/"
  // });
  // await pyodide.loadPackage("micropip");
  // const micropip = pyodide.pyimport("micropip");
  // await micropip.install("geopandas");
  // // const res = await fetch("kralingseveer_buildings.json");
  // const data = JSON.stringify(bdata);
  // pyodide.runPython(`
  //   import geopandas as gpd
  //   import json
  //   import io
  //   from shapely import Polygon, convex_hull
  //   gdf = gpd.read_file(io.StringIO('${data}'), fid_as_index=True).set_index("id")
  // `);
  // pyodideInstance.value = pyodide;
});
</script>

<style lang="scss">
@import "maplibre-gl/dist/maplibre-gl.css";

// Used to make the maplibre tool holders transparent and click-through, for the charts mainly.
// If you want chart tooltips to work, then you must use `pointer-events: auto` on the sub-divs containing them.
// but then they are also no longer clickthrough and may interfere with using the map.
.translucent {
  background-color: rgba(255, 255, 255, 0.05);
  box-shadow: 0 0 10px 5px rgba(250, 249, 249, 0.01) inset !important;
  pointer-events: none;
}
</style>
