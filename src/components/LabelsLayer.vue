<template>
  <g class="layer-labels">
    <text
      v-for="(p, i) in positiveBars"
      :key="i"
      :x="p.x + p.width / 2"
      :y="p.y - 5"
      text-anchor="middle"
      font-size="12"
      :fill="labelStyle?.fill"
    >
      {{ valueOf(p)?.toLocaleString().split(".")[0] }}
    </text>
  </g>
</template>

<script lang="ts">
import { computed, defineComponent } from "vue";
import { useBars, type Rectangle } from "vue3-charts";

export default defineComponent({
  name: "Labels",
  props: {
    dataKeys: {
      type: Object as () => [string, string],
      required: true
    },
    labelStyle: {
      type: Object,
      required: false
    }
  },
  setup(props) {
    const { bars } = useBars(props.dataKeys, { gap: 5 });
    // The value that a bar represents, which is the second data key.
    const valueOf = (bar: Rectangle) => bar.props.data[props.dataKeys[1]];
    // Only bars with a positive value get a label.
    const positiveBars = computed(() =>
      bars.value.filter(bar => Number(valueOf(bar)) > 0)
    );
    return { positiveBars, valueOf };
  }
});
</script>
