<script setup lang="ts">
import DownloadFromStrava from '@/components/DownloadFromStrava.vue';
import HeadingSmall from '@/components/HeadingSmall.vue';
import Layout from '@/layouts/my/Layout.vue';
import SettingsLayout from '@/layouts/settings/SettingsLayout.vue';
import { useStrearchData } from '@/stores/StrearchStore';

const strearchData = useStrearchData();

function get_activities() {
    strearchData.initActivities(true);
}
</script>

<template>
    <Layout>
        <Head title="Profile settings" />

        <SettingsLayout>
            <div class="">
                <HeadingSmall title="Maintenance" description="Perform maintenance tasks" />

                <div class="mt-6 flex justify-start">
                    <DownloadFromStrava @newdownload="get_activities" :flag="23"></DownloadFromStrava>
                    <span class="">Re-download all activities from Strava</span>
                </div>
            </div>
        </SettingsLayout>
    </Layout>
</template>
