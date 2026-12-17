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
              :columns="retrofitTableColumns"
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
              {{ archetypeLabel }}
            </div>
            <div class="bg-blue-grey-1">
              <q-img
                v-if="buildingIdToVisualize != null"
                :src="`api/idf/?bag_id=${encodeURIComponent(buildingIdToVisualize)}&user_id=${encodeURIComponent(user_uuid)}&v=${idfImageVersion}`"
                style="margin: auto"
                width="128"
                height="128"
                :ratio="16 / 10"
              >
              </q-img>
            </div>

            <q-separator></q-separator>
            <RetrofitSelection
              v-model:passive="passiveRetrofit"
              v-model:heating="heatingRetrofit"
              v-model:cooling="coolingRetrofit"
              :passive-options="PASSIVE_RETROFITS"
              :heating-options="ACTIVE_HEATING_RETROFITS"
              :cooling-options="ACTIVE_COOLING_RETROFITS"
              :default-passive="DEFAULT_PASSIVE_RETROFIT"
              :default-heating="DEFAULT_HEATING_RETROFIT"
              :default-cooling="DEFAULT_COOLING_RETROFIT"
            />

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
                :axis="histogramAxis"
                :margin="{ left: 10, right: 20, top: 10, bottom: 10 }"
              >
                <template #layers>
                  <Area
                    :dataKeys="['x', 'y']"
                    type="monotone"
                    :areaStyle="{ fill: '#1976d2', stroke: '#1976d2' }"
                  />
                  <Marker
                    v-if="
                      selectedSquareFeatureValue != undefined &&
                      selectedSquareFeatureValue >= dataLowHist
                    "
                    :value="
                      Math.min(
                        Math.max(selectedSquareFeatureValue, dataLowHist),
                        dataHighHist
                      )
                    "
                    label="Square"
                    color="#e76f51"
                    :strokeWidth="3"
                    strokeDasharray="0"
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
                    :key="beforeRetrofitData.selected.heat ?? 0"
                    :size="{
                      width: 300,
                      height: Math.min(1000, windowHeight - 250)
                    }"
                    :data="[
                      {
                        name: beforeRetrofitData.name,
                        ...zeroIfNull(beforeRetrofitData.selected)
                      },
                      {
                        name: afterRetrofitData.name,
                        ...zeroIfNull(afterRetrofitData.selected)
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
                    :key="beforeRetrofitData.selected.under ?? 0"
                    :size="{
                      width: 200,
                      height: Math.min(250, windowHeight - 250)
                    }"
                    :data="[
                      {
                        name: beforeRetrofitData.name,
                        ...zeroIfNull(beforeRetrofitData.selected)
                      },
                      {
                        name: afterRetrofitData.name,
                        ...zeroIfNull(afterRetrofitData.selected)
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
                ><td align="right">{{ HEAT_DEMAND_MAX }}</td>
                <td align="right" rowspan="8">
                  <div
                    :style="`height:128px;width:16px;background: linear-gradient(0deg,${HEAT_DEMAND_LOW_COLOR} 0%, ${HEAT_DEMAND_HIGH_COLOR} 100%);`"
                  ></div
                ></td>
              </tr>
              <tr><td>.</td></tr>
              <tr><td>.</td></tr>
              <tr><td>.</td></tr>
              <tr
                ><td align="right">{{ HEAT_DEMAND_MIN }}</td></tr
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
import { useQuasar, type QTableColumn } from "quasar";
import { v4 as uuidv4 } from "uuid";

import {
  RetrofitStyle,
  RETROFIT_VALUES,
  ActiveRetrofitValue,
  PassiveRetrofitValue,
  RETROFIT_VALUES_EXTRA,
  RetrofitResult,
  type RetrofitValueName,
  type RetrofitValuePrefix,
  RetrofittedBuilding,
  isRetrofitted
} from "@/models/retrofit";
import {
  ACTIVE_COOLING_RETROFITS,
  ACTIVE_HEATING_RETROFITS,
  DEFAULT_COOLING_RETROFIT,
  DEFAULT_HEATING_RETROFIT,
  DEFAULT_PASSIVE_RETROFIT,
  PASSIVE_RETROFITS,
  RETROFIT_DEFAULTS
} from "@/models/retrofitOptions";
import {
  fetchBuildings,
  fetchRetrofits,
  predictRetrofits,
  requestJson,
  resetRetrofits,
  runRequest
} from "@/api";
import { remainingCredits, selectionRetrofitCost } from "@/utils/cost";
import { buildPredictRequest, isDefaultSelection } from "@/utils/predict";
import {
  emptyFeatureCollection,
  type BuildingProperties,
  type BuildingCollection,
  type SquareCollection,
  type SquareFeature
} from "@/models/geo";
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
  Tooltip,
  type AxisConfig,
  type ChartAxisOptions
} from "vue3-charts";
import Labels from "@/components/LabelsLayer.vue"; // Custom component for labels above the bars.
import RetrofitSelection from "@/components/RetrofitSelection.vue";

// Docs: https://turfjs.org/
import { center } from "@turf/turf";
import type { FeatureCollection } from "geojson";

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
import {
  setWorkerUrl,
  type ExpressionSpecification,
  type FillExtrusionLayerSpecification,
  type FillLayerSpecification,
  type LineLayerSpecification,
  type MapLayerMouseEvent
} from "maplibre-gl";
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

// Sanity checks to perform for the buildings.
// NOTE: A missing value (`undefined` or `null`) never violates a check.
const buildingSanityChecks: BuildingSanityCheck[] = [
  {
    violated: building => (building?.total_floor_area ?? 0) > 500,
    message: "Very large total floor area"
  },
  {
    violated: building => (building?.ground_floor_area ?? 0) > 500,
    message: "Very large building footprint"
  },
  {
    violated: building => (building?.pp_ht_floor ?? 0) > 4,
    message: "Floor height is very tall"
  },
  {
    violated: building => (building?.pp_ht_floor ?? Infinity) < 2,
    message: "Floor height is very short"
  },
  {
    violated: building => (building?.compact_ratio ?? 0) > 5,
    message: "Very high compactness ratio"
  },
  {
    violated: building =>
      building?.archetype == 1 && (building?.adiab_wall_area ?? 0) > 0,
    message: "Detached building with adiabatic walls"
  }
];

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
const paintSocial: FillLayerSpecification["paint"] = {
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

const paintBoundaries: LineLayerSpecification["paint"] = {
  "line-color": "#fc0000",
  "line-opacity": 0.5,
  "line-width": 2
};

const paintSocialSelection: LineLayerSpecification["paint"] = {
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

// The heating demand range (kWh/m²) of the building colors, which is also shown in the legend.
const HEAT_DEMAND_MIN = 0;
const HEAT_DEMAND_MAX = 400;
const HEAT_DEMAND_LOW_COLOR = "#31ff49";
const HEAT_DEMAND_HIGH_COLOR = "#ff6200";

const paintBuildings: FillExtrusionLayerSpecification["paint"] = {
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
      ["to-number", ["get", "init_heat"], 0], // Numerical GeoJSON property, `null` (no data) becomes 0
      HEAT_DEMAND_MIN,
      HEAT_DEMAND_LOW_COLOR,
      HEAT_DEMAND_MAX,
      HEAT_DEMAND_HIGH_COLOR
    ]
  ]
};

//========================================================================
// REACTIVITY - VARIABLES
//========================================================================

// This stores the building features. To access the properties of the features conveniently per building ID, use
// the computed 'buildingProperties', which uses integer building ID keys like the backend does.
const buildings = ref<BuildingCollection>(emptyFeatureCollection());

// The currently selected cooling/heating retrofit.
const coolingRetrofit = ref<ActiveRetrofitValue>(DEFAULT_COOLING_RETROFIT);
const heatingRetrofit = ref<ActiveRetrofitValue>(DEFAULT_HEATING_RETROFIT);

// The currently selected passive retrofit.
const passiveRetrofit = ref<PassiveRetrofitValue>(DEFAULT_PASSIVE_RETROFIT);

// Refs for the expansion menus in the side panel.
const showSocialFeatures = ref<boolean>(false);
const showComputedFeatures = ref<boolean>(false);

// The currently selected tool.
const currentTool = ref<"general" | "select">("general");
const idfImageVersion = ref(0); // Incremented after each successful predict/reset, so that the browser does not show a cached image.

// Selection refs.
// NOTE: To support selecting multiple squares, you will have to change this to a list and adapt the other methods that use it.
const selectedSquareId = ref<number>();
const selectedBuildingIds = ref<number[]>([]);
const buildingIdToVisualize = ref<number>(); // The building whose chip is highlighted and 3D visualizatio is retrieved.

// Refs for the loaded JSON data.
const boundariesJSON = ref<FeatureCollection>(emptyFeatureCollection());
const socialJSON = ref<SquareCollection>();

// Refs for the tooltip popup that shows building retrofits.
const popupCoordinates = ref<[number, number]>([0, 0]);
const popupShow = ref(false);
const popupText = ref("");

// The currently selected social feature to visualize.
const socialFeature = ref<SocialFeature["value"]>();

// All the buildings that have been retrofitted so far for this user.
const retrofittedBuildings = ref<Record<string, RetrofittedBuilding>>({});

//========================================================================
// REACTIVITY - COMPUTED
//========================================================================

// A convenient way to access building feature properties. See backend for which properties are injected into the features.
const buildingProperties = computed(
  () =>
    new Map<number, BuildingProperties>(
      buildings.value.features.flatMap(b =>
        b.id == null ? [] : [[parseInt(String(b.id)), b.properties] as const]
      )
    )
);

// The archetype of the building that is visualized in the computation panel.
const archetypeLabel = computed(() => {
  const id = buildingIdToVisualize.value;
  if (id == null) return "---";
  const archetype = buildingProperties.value.get(id)?.archetype;
  return (archetype != null ? archetypeMap[archetype] : undefined) ?? "Unknown";
});

// The columns of the retrofit information table. The first column holds the row names.
const retrofitTableColumns: QTableColumn[] = (
  ["name", ...RETROFIT_VALUES] as const
).map(r => ({
  name: r,
  label: r === "name" ? "" : (retrofitStyle[r].label.split(" ")[0] ?? ""),
  field: r,
  format: (val: unknown) =>
    val == null ? "–" : `${typeof val === "number" ? val.toFixed(2) : val} `,
  headerStyle: "width: 8px",
  autoWidth: false
}));

// Get the remaining spendable credits based on current retrofit costs and the max allowance.
const credits = computed<number>(() =>
  remainingCredits(retrofittedBuildings.value)
);

// Gets the retrofit cost of the currently selected buildings and options.
const retrofitCost = computed<number>(() =>
  selectionRetrofitCost(
    {
      buildingIds: selectedBuildingIds.value,
      cooling: coolingRetrofit.value,
      heating: heatingRetrofit.value,
      passive: passiveRetrofit.value
    },
    retrofittedBuildings.value
  )
);

// The labels of all the social features, by feature name. Quasar/Vue tend to hide the item label from the publically
// accessible fields of a ref (the `socialFeature` only holds the `value` of an option), so it is looked up here.
// NOTE: New social categories need to be added to this list manually.
const socialLabels = new Map(
  [
    ...socialFeaturesDemographic,
    ...socialFeaturesFinancial,
    ...socialFeaturesHousehold,
    ...socialFeaturesTenure,
    ...socialFeaturesUsage
  ].map(s => [s.value.name, s.label])
);

// Gets the current social label.
const socialLabel = computed(() =>
  socialFeature.value ? socialLabels.get(socialFeature.value.name) : undefined
);

// Values of all the squares of the currently selected social feature.
const socialValues = computed<number[]>(() => {
  const name = socialFeature.value?.name;
  if (name === undefined) return [];
  return (socialJSON.value?.features ?? [])
    .map(f => f.properties[name])
    .filter((v): v is number => typeof v === "number" && v > 0);
});

// Converts a (nested) result of numpy-ts into a flat array of numbers.
function toNumbers(values: unknown): number[] {
  if (!Array.isArray(values) || !values.every(v => typeof v === "number")) {
    throw new Error("Expected a flat array of numbers");
  }
  return values;
}

// A percentile of the values, `q` in percent.
function percentile(values: number[], q: number): number {
  const result = np.percentile(np.array(values), q);
  if (typeof result !== "number") {
    throw new Error("Expected percentile to be a number");
  }
  return result;
}

// A histogram computed from the above values. The first bin edge is included by duplicating the bin, to achieve a better
// visualization that includes the zero bar. This is needed because the charting library does not have
// support for histograms at all, so it is approximated with an area chart instead. It's an example of the fence-post problem.
const hist = computed(() => {
  const uniqueCount = new Set(socialValues.value).size;
  const bins = uniqueCount > 15 ? 10 : uniqueCount - 2;
  const [counts, binEdges] = np.histogram(np.array(socialValues.value), bins);

  const edges = toNumbers(binEdges.toArray());
  const carr = toNumbers(counts.toArray());
  const first = carr[0];
  if (first === undefined) return [];
  return [first, ...carr].map((c, i) => {
    return { x: Math.round(edges[i] ?? 0), y: c };
  });
});

// Highest and lowest values of the computed histogram.
const dataHighHist = computed(() => hist.value.at(-1)?.x ?? 0);
const dataLowHist = computed(() => hist.value[0]?.x ?? 0);

// Approximately highest and lowest values in the data. This is to avoid outliers from skewing the visuals too much.
const dataHighApprox = computed(() => percentile(socialValues.value, 99.99));
const dataLowApprox = computed(() => percentile(socialValues.value, 0.01));

// Derives a layer styling for the social features layer from the currently selected feature using gradients,
// based on the colors specified for the feature.
const paintSocialFill = computed<FillLayerSpecification["paint"]>(() => {
  const feature = socialFeature.value;
  if (feature) {
    const stops: (number | string)[] = [
      dataLowApprox.value,
      feature.lowColor,
      ...(feature.midColor
        ? [percentile(socialValues.value, 50), feature.midColor]
        : []),
      dataHighApprox.value,
      feature.highColor
    ];
    return {
      "fill-color": [
        "interpolate",
        ["linear"],
        ["get", feature.name], // Numerical GeoJSON property
        ...stops
      ] as ExpressionSpecification
    };
  } else {
    return {};
  }
});

// The feature value of the square that is currently selected. It is read from 'socialJSON', where the index of a square
// in the feature array equals its generated maplibre feature id (`:generate-id="true"` on the same GeoJSON file).
function getSquareFeature(squareId: number): SquareFeature | undefined {
  return socialJSON.value?.features[squareId];
}
const selectedSquareFeatureValue = computed<number | undefined>(() => {
  if (socialFeature.value && selectedSquareId.value != undefined) {
    const value = getSquareFeature(selectedSquareId.value)?.properties[
      socialFeature.value.name
    ];
    return typeof value === "number" ? value : undefined;
  } else {
    return undefined;
  }
});

// The axes of the histogram chart.
// NOTE: `trigger` is not a property of the chart axis. It is a workaround for making the Marker reactive, as the chart
//       is redrawn when the axis configuration changes.
const histogramAxis = computed<
  ChartAxisOptions & {
    primary: Partial<AxisConfig> & { trigger?: number | undefined };
  }
>(() => ({
  primary: {
    type: "linear",
    domain: [dataLowHist.value, dataHighHist.value],
    trigger: selectedSquareFeatureValue.value
  },
  secondary: {
    type: "linear",
    ticks: 3
  }
}));

// The retrofit values of the selected buildings, for a graph. The values are read from the building properties that start
// with `prefix`. Buildings without a retrofit fall back to their initial values if `fallbackPrefix` is given.
function getRetrofitResult(
  name: string,
  prefix: RetrofitValuePrefix,
  fallbackPrefix?: RetrofitValuePrefix
): RetrofitResult {
  return {
    name,
    selected: Object.fromEntries(
      [...RETROFIT_VALUES, ...RETROFIT_VALUES_EXTRA].map(attr => [
        attr,
        getDenormalizedRetrofitValue(
          selectedBuildingIds.value,
          `${prefix}_${attr}`,
          fallbackPrefix && `${fallbackPrefix}_${attr}`
        )
      ])
    ) as RetrofitResult["selected"]
  };
}

// The initial retrofit values (the left part of the graph). It distinguishes between selected buildings and all buildings (in a square).
const beforeRetrofitData = computed(() => getRetrofitResult("Before", "init"));

// The predicted retrofit values (the left part of the graph). It distinguishes between selected buildings and all buildings (in a square).
// Buildings without a retrofit fall back to their initial value.
const afterRetrofitData = computed(() =>
  getRetrofitResult("After", "pred", "init")
);

// Used for limiting the left retrofit chart, that shows the values specified in `RETROFIT_VALUES`.
const maxRetroValue = computed(() =>
  Math.max(
    ...RETROFIT_VALUES.map(r => beforeRetrofitData.value.selected[r] ?? 0),
    ...RETROFIT_VALUES.map(r => afterRetrofitData.value.selected[r] ?? 0)
  )
);

// Used for limiting the right retrofit chart, that shows the values specified in `RETROFIT_VALUES_EXTRA` (overheating/underheating).
const maxRetroValueExtra = computed(() =>
  Math.max(
    ...RETROFIT_VALUES_EXTRA.map(
      r => beforeRetrofitData.value.selected[r] ?? 0
    ),
    ...RETROFIT_VALUES_EXTRA.map(r => afterRetrofitData.value.selected[r] ?? 0)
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
let popupTimeout: ReturnType<typeof setTimeout> | undefined = undefined;
let activeTouchId = null;

//========================================================================
// FUNCTIONS
//========================================================================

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

// Performs a backend request through the API layer. On failure a notification with the status is shown and `ok` is false.
function apiRequest<T>(what: string, request: () => Promise<T>) {
  return runRequest(what, request, message);
}

// Gets the numeric id of a map feature. Maplibre converts numeric feature ids to numbers, ids that are not numeric
// are not supported.
function featureId(feature: { id?: string | number | undefined } | undefined) {
  const id = Number(feature?.id);
  return feature?.id == null || Number.isNaN(id) ? undefined : id;
}

// Event handler for clicking a building. If CTRL or Command is held, you can select multiple buildings, otherwise a single building is selected.
// If no building was clicked, the building are deselected.
async function clickBuilding(e: MapLayerMouseEvent) {
  const clickedId = featureId(e.features?.[0]);
  if (clickedId === undefined) return;

  if (e.originalEvent.ctrlKey || e.originalEvent.metaKey) {
    if (!selectedBuildingIds.value.includes(clickedId)) {
      selectBuildings([...selectedBuildingIds.value, clickedId]);
    } else {
      selectBuildings(selectedBuildingIds.value.filter(id => id != clickedId));
    }
  } else {
    selectBuildings([clickedId]);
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
      const res = await apiRequest("Reset", () =>
        resetRetrofits(user_uuid.value)
      );
      if (!res.ok) return;

      // Remove all retrofit feature highlights for the buildings that were retrofitted.
      for (const building_id of Object.keys(retrofittedBuildings.value)) {
        mapHolder?.map?.setFeatureState(
          { source: "buildings", id: parseInt(building_id) },
          { retrofit: false }
        );
      }

      // Remove the retrofit highlight of all squares that contain retrofitted buildings. This does not depend on which
      // map tiles are currently loaded.
      for (const squareId of new Set(
        Object.values(retrofittedBuildings.value).map(b => b.square_id)
      )) {
        if (squareId != undefined) {
          mapHolder?.map?.setFeatureState(
            { source: "geojson", id: squareId },
            { retrofit: false }
          );
        }
      }

      // Reset the reactive state.
      retrofittedBuildings.value = {};
      idfImageVersion.value++;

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
      const selection = {
        buildingIds: ids,
        passive: passiveRetrofit.value,
        cooling: coolingRetrofit.value,
        heating: heatingRetrofit.value,
        squareId: square
      };
      if (isDefaultSelection(selection, RETROFIT_DEFAULTS)) {
        message(
          `Default retrofits selected, resetting retrofits for buildings: ${ids}`,
          "grey"
        );
      } else {
        message(`Computing retrofit impact for buildings: ${ids}`);
      }

      // Request prediction. See backend for the Pydantic models used.
      const result = await apiRequest("Retrofit computation", () =>
        predictRetrofits(
          user_uuid.value,
          buildPredictRequest(selection, RETROFIT_DEFAULTS)
        )
      );
      if (!result.ok) return;
      const json = result.data;
      idfImageVersion.value++;

      // Update the retrofitted buildings ref. A bit crude.
      for (const buildingId of ids) {
        const prediction = json[buildingId];
        if (!prediction) {
          message(
            `No prediction was returned for building ${buildingId}.`,
            "negative"
          );
          continue;
        }

        const hasRetrofit = isRetrofitted(prediction);
        if (buildingId in retrofittedBuildings.value && !hasRetrofit) {
          delete retrofittedBuildings.value[buildingId.toString()];
          mapHolder?.map?.setFeatureState(
            { source: "buildings", id: buildingId },
            { retrofit: false }
          );
        } else if (hasRetrofit) {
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
function hoverBuildingEnter(e: MapLayerMouseEvent) {
  const feature = e.features?.[0];
  const buildingId = featureId(feature);
  if (feature && buildingId !== undefined) {
    if (hoveredBuildingId !== undefined) {
      mapHolder?.map?.setFeatureState(
        { source: "buildings", id: hoveredBuildingId },
        { hover: false }
      );
      popupShow.value = false;
      clearTimeout(popupTimeout);
    }
    hoveredBuildingId = buildingId;

    mapHolder?.map?.setFeatureState(
      { source: "buildings", id: hoveredBuildingId },
      { hover: true }
    );

    popupCoordinates.value = [e.lngLat.lng, e.lngLat.lat];
    if (feature.properties.has_retrofit) {
      clearTimeout(popupTimeout);
      // NOTE: `retrofit_details` is a JSON-encoded string, because map features can only hold primitive properties.
      const retrofit_details: {
        passive?: { name: string };
        active?: { name: string }[];
      } = JSON.parse(feature.properties.retrofit_details);
      const passive_retrofit = retrofit_details.passive ?? { name: "none" };
      const active_retrofits = retrofit_details.active;

      popupText.value = `Retrofit Details | Passive: ${passive_retrofit?.name} | Active: ${active_retrofits && active_retrofits.length > 0 ? active_retrofits.map(r => r?.name).join(", ") : "none"} |`;
      popupTimeout = setTimeout(() => {
        if (hoveredBuildingId !== undefined) {
          popupShow.value = true;
        }
      }, 500);
    }
  }
}

// Event handler for when the mouse leaves a building feature.
function hoverBuildingLeave() {
  if (hoveredBuildingId !== undefined) {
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
function hoverSquareEnter(e: MapLayerMouseEvent) {
  const squareId = featureId(e.features?.[0]);
  if (squareId !== undefined) {
    if (hoveredSquareId != undefined) {
      mapHolder?.map?.getCanvas().style.setProperty("cursor", "pointer");
      mapHolder?.map?.setFeatureState(
        { source: "geojson", id: hoveredSquareId },
        { hover: false }
      );
    }

    // If the square is already selected and we are close enough, don't highlight it.
    if (
      selectedSquareId.value === squareId &&
      (mapHolder.map?.getZoom() ?? 0) > 17
    )
      return;

    hoveredSquareId = squareId;
    mapHolder?.map?.setFeatureState(
      { source: "geojson", id: hoveredSquareId },
      { hover: true }
    );
  }
}

// Event handler for when the mouse leaves a social feature square.
function hoverSquareLeave() {
  if (hoveredSquareId != undefined) {
    mapHolder?.map?.getCanvas().style.setProperty("cursor", "");
    mapHolder?.map?.setFeatureState(
      { source: "geojson", id: hoveredSquareId },
      { hover: false }
    );
  }
  hoveredSquareId = undefined;
}

// Event handler for when the user zooms the map. It makes the squares fade as the map is more zoomed in, so that the buildings become more visible.
function fadeSquare() {
  // NOTE: `fill-opacity` is a `case` expression (see `paintSocial`), so the faded value has to be put into that
  //       expression instead of replacing it with a number, otherwise the hover highlight would be lost.
  const map = mapHolder?.map;
  if (!map) return;
  const faded = Math.min(
    1,
    (0.9 * Math.pow(defaultZoom, 4)) / Math.pow(map.getZoom(), 4)
  );
  map.setPaintProperty("geojson", "fill-opacity", [
    "case",
    ["boolean", ["feature-state", "hover"], false],
    Math.min(1, faded + 0.25),
    faded
  ]);
}

// Replaces `null` values by 0, for the charts.
const zeroIfNull = (values: RetrofitResult["selected"]) =>
  Object.fromEntries(Object.entries(values).map(([k, v]) => [k, v ?? 0]));

// Gets the floor-area weighted average of an attribute over the given buildings (i.e. the total value divided by the
// total area of the buildings). Buildings that have no value (`null`/`undefined`/NaN) or no floor area are skipped in
// both the numerator and the denominator. Returns `null` if no building is left (e.g. an empty selection).
// If `fallbackAttribute` is given, it is used for buildings without a value for `attribute`, and also for buildings
// without a retrofit (the backend may still send 0 for the `pred_` values of those buildings).
const getDenormalizedRetrofitValue = function (
  ids: number[],
  attribute: RetrofitValueName,
  fallbackAttribute?: RetrofitValueName
): number | null {
  let numer = 0;
  let denom = 0;
  for (const id of ids) {
    const b: any = buildingProperties.value.get(id);
    const area = b?.total_floor_area;
    const own = fallbackAttribute && !b?.has_retrofit ? null : b?.[attribute];
    const value = own ?? (fallbackAttribute ? b?.[fallbackAttribute] : null);
    if (!Number.isFinite(value) || !Number.isFinite(area) || !(area > 0)) {
      continue;
    }
    numer += value * area;
    denom += area;
  }
  return denom > 0 ? numer / denom : null;
};

// Loads the buildings given a square ID.
// NOTE: The square is read from `socialJSON` (the complete GeoJSON), because maplibre cuts polygons up per tile.
//       The index of a feature in `socialJSON` is its generated maplibre feature id.
// Returns false if the request failed (a notification has been shown). Responses that are not for the latest request are ignored.
let buildingsRequestId = 0;
async function loadBuildings(
  squareId: number,
  flyToSquare = false
): Promise<boolean> {
  const requestId = ++buildingsRequestId;
  const combined = getSquareFeature(squareId);
  const square = combined?.geometry.coordinates[0];
  if (!combined || !square) {
    console.error(`Square ${squareId} not found in the loaded GeoJSON`);
    message(`Square ${squareId} could not be found.`, "negative");
    return false;
  }

  // Zoom in on and pan to the square, only when the user clicked it.
  if (flyToSquare) {
    const [lng, lat] = center(combined).geometry.coordinates;
    if (lng !== undefined && lat !== undefined) {
      mapHolder?.map?.flyTo({ center: [lng, lat], zoom: 18 });
    }
  }

  // NOTE: This is for when we actually will use a backend.
  const fetched = await apiRequest("Loading buildings", () =>
    fetchBuildings(user_uuid.value, square, squareId)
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
    if (building.id != null && building.properties.has_retrofit) {
      mapHolder?.map?.setFeatureState(
        { source: "buildings", id: parseInt(String(building.id)) },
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
async function clickSquare(e: MapLayerMouseEvent) {
  if (e.defaultPrevented) return;

  const clickedSquareId = featureId(e.features?.[0]);
  if (clickedSquareId !== undefined) {
    // Don't click the square if it is already selected and we are zoomed in far enough.
    // This prevents annoying jumping around when clicking buildings.
    if (
      selectedSquareId.value === clickedSquareId &&
      (mapHolder.map?.getZoom() ?? 0) > 17
    )
      return;

    const previousSquareId = selectedSquareId.value;
    if (selectedSquareId.value != undefined) {
      mapHolder?.map?.setFeatureState(
        { source: "geojson", id: selectedSquareId.value },
        { selected: false }
      );
    }
    selectedSquareId.value = clickedSquareId;
    selectBuildings([]);
    mapHolder?.map?.setFeatureState(
      { source: "geojson", id: clickedSquareId },
      { selected: true }
    );

    // If loading fails, roll back to the previous square, which still has its buildings displayed.
    const newSquareId = clickedSquareId;
    if (!(await loadBuildings(newSquareId, true))) {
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
const handleMouseDownCapture = (e: MouseEvent) => {
  if (e.button !== 0 || e.shiftKey) return;

  Object.defineProperty(e, "shiftKey", {
    get: () => currentTool.value == "select"
  });
};

// Touch events are translated to the mouse events that make the box selection work.
const mapEvents = {
  touchstart: "mousedown",
  touchmove: "mousemove",
  touchend: "mouseup"
} as const;

const handleTouch = (e: TouchEvent) => {
  const mouseEventType = mapEvents[e.type as keyof typeof mapEvents];
  const touch = e.changedTouches[0];
  if (
    currentTool.value != "select" ||
    e.touches.length > 1 ||
    !mouseEventType ||
    !touch
  )
    return;
  e.preventDefault();
  e.stopImmediatePropagation();

  e.target?.dispatchEvent(
    new MouseEvent(mouseEventType, {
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

    (["touchstart", "touchmove", "touchend"] as const).forEach(type =>
      container.addEventListener(type, handleTouch, {
        capture: true,
        passive: false
      })
    );

    // Keep track of retroed buildings so far.
    const retrofits = await apiRequest("Loading retrofits", () =>
      fetchRetrofits(user_uuid.value)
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
        ...new Set(
          features
            .map(feature => featureId(feature))
            .filter(id => id !== undefined)
        )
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

  const boundaries = await apiRequest("Loading boundaries", () =>
    requestJson<FeatureCollection>(boundaryUrl)
  );
  if (boundaries.ok) {
    boundariesJSON.value = {
      type: "FeatureCollection",
      features: boundaries.data.features.map(feature => {
        const point = center(feature);
        point.properties = { ...feature.properties };
        return point;
      })
    };
  }

  const squares = await apiRequest("Loading squares", () =>
    requestJson<SquareCollection>(rotterdamUrl)
  );
  if (squares.ok) {
    socialJSON.value = squares.data;
  }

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
