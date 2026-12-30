import { Image } from "expo-image";
import * as WebBrowser from "expo-web-browser";
import type { ReactNode } from "react";
import { Text as RNText, View } from "react-native";
import { Pressable } from "@/components/ui/Pressable";

import { ClubScreen, SectionTitle } from "@/components/match/ClubScreen";
import { CoverNote } from "@/components/match/MatchHero";
import { RowSkeleton } from "@/components/match/MatchRow";
import { useNow } from "@/components/native";
import { Button } from "@/components/ui/Button";
import { Text } from "@/components/ui/Text";
import { useClub } from "@/lib/club";
import { ago } from "@/lib/dates";
import type { Article } from "@/lib/news";
import { cover, fonts } from "@/lib/theme";
import { useNews } from "@/lib/useNews";

function read(article: Article) {
  WebBrowser.openBrowserAsync(article.url).catch(() => {});
}

function Lead({ article, now }: { article: Article; now: number }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${article.title}. ${ago(article.published, now)}. Opens the story`}
      onPress={() => read(article)}
      className="active:opacity-70"
    >
      {article.image ? (
        <Image
          source={{ uri: article.image }}
          style={{ width: "100%", aspectRatio: 16 / 9, borderRadius: 12, backgroundColor: cover.fill }}
          contentFit="cover"
          transition={200}
        />
      ) : null}
      <RNText
        numberOfLines={4}
        style={{ fontFamily: fonts.display, fontSize: 28, lineHeight: 34, color: cover.ink, marginTop: article.image ? 12 : 0 }}
      >
        {article.title}
      </RNText>
      <RNText style={{ fontSize: 13, lineHeight: 18, color: cover.inkMuted, marginTop: 4 }}>
        {ago(article.published, now)}, {article.source}
      </RNText>
    </Pressable>
  );
}

function Row({ article, now }: { article: Article; now: number }) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityLabel={`${article.title}. ${ago(article.published, now)}. Opens the story`}
      onPress={() => read(article)}
      className="min-h-[84px] flex-row items-center gap-item bg-background px-margin py-stack active:bg-secondary"
    >
      <View className="h-[68px] w-[120px] overflow-hidden rounded-control bg-muted">
        {article.image ? <Image source={{ uri: article.image }} style={{ width: 120, height: 68 }} contentFit="cover" transition={200} /> : null}
      </View>
      <View className="flex-1">
        <Text numberOfLines={3} className="text-[17px] font-semibold leading-[22px]">
          {article.title}
        </Text>
        <Text numberOfLines={1} className="text-[13px] leading-[18px] text-muted-foreground">
          {ago(article.published, now)}, {article.source}
        </Text>
      </View>
    </Pressable>
  );
}

const waiting = ["a", "b", "c", "d"];

export function NewsSection({ above }: { above: ReactNode }) {
  const { club } = useClub();
  const { articles, loading, failed, reload } = useNews(club.key);
  const now = useNow("minute").getTime();
  const [first, ...rest] = articles;
  return (
    <ClubScreen<Article>
      above={above}
      onPull={reload}
      hero={() =>
        first ? (
          <Lead article={first} now={now} />
        ) : (
          <CoverNote title={loading ? "Fetching the headlines" : "No headlines"} detail={loading ? undefined : `Nothing new about ${club.name} right now.`} />
        )
      }
      lead={() =>
        rest.length > 0 ? (
          <SectionTitle>More headlines</SectionTitle>
        ) : loading ? (
          <View className="pt-inset">
            {waiting.map((k) => (
              <RowSkeleton key={k} />
            ))}
          </View>
        ) : failed ? (
          <View className="gap-item px-margin pt-group">
            <Text className="text-[17px] leading-[22px] text-muted-foreground">Couldn't load the headlines.</Text>
            <Button onPress={reload}>Try again</Button>
          </View>
        ) : null
      }
      rows={() => rest}
      renderRow={(article) => <Row article={article} now={now} />}
      keyOf={(article) => article.id}
      separator={false}
      empty=""
      note={first ? "Stories open on the website of whoever wrote them. New ones arrive every ten minutes." : " "}
    />
  );
}
