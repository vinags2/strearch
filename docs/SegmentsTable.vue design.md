When entering SegmentsTable.vue...

- if something is selected,
    - show a list of the segments on that activity
        - if no segments, display message 'no segments found'
    - set the title to the activity's title and include the date of the activity
- if nothing selected,
    - show a list of all segments of all activities
    - set the title to 'All segments ridden'

When viewing the list of segments,

- allow users to multiselect segments (either with a checkbox, or inbuilt multiple selection of primevue table) and then,
  upon clicking on ' show activities',
    - show the list of activities that include the selected segments (probably in the activitiestable.vue)
    - modify the newly-created filter to show only the segments that include at least one of the selected activities, and
      show the selected segments as selected
- include an icon for each segment to,
    - show all efforts for the selected segment

Need to create:

- a segment filter for filtering the activitiestable.vue
- a SegmentTable.vue with:
    - a checkbox to select a segment
    - an icon to show all efforts for a selected segment
    - a button to show all activities that included the selected segments
