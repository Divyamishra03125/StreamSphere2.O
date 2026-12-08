package com.streamsphere.streaming;

import com.streamsphere.exception.RangeNotSatisfiableException;
import com.streamsphere.streaming.service.ByteRange;
import com.streamsphere.streaming.service.ByteRangeParser;
import org.junit.jupiter.api.Test;

import java.util.Optional;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class ByteRangeParserTest {

    private final ByteRangeParser parser = new ByteRangeParser();

    @Test
    void returnsEmptyWhenRangeHeaderMissing() {
        assertThat(parser.parse(null, 1000L)).isEmpty();
        assertThat(parser.parse("   ", 1000L)).isEmpty();
    }

    @Test
    void parsesExplicitByteRange() {
        Optional<ByteRange> range = parser.parse("bytes=0-1023", 10000L);
        assertThat(range).isPresent();
        assertThat(range.get().start()).isZero();
        assertThat(range.get().end()).isEqualTo(1023L);
        assertThat(range.get().contentLength()).isEqualTo(1024L);
        assertThat(range.get().toContentRangeHeader()).isEqualTo("bytes 0-1023/10000");
    }

    @Test
    void clampsEndToLastByte() {
        ByteRange range = parser.parse("bytes=900-5000", 1000L).orElseThrow();
        assertThat(range.start()).isEqualTo(900L);
        assertThat(range.end()).isEqualTo(999L);
        assertThat(range.contentLength()).isEqualTo(100L);
    }

    @Test
    void parsesOpenEndedRange() {
        ByteRange range = parser.parse("bytes=500-", 1000L).orElseThrow();
        assertThat(range.start()).isEqualTo(500L);
        assertThat(range.end()).isEqualTo(999L);
        assertThat(range.contentLength()).isEqualTo(500L);
    }

    @Test
    void parsesSuffixRange() {
        ByteRange range = parser.parse("bytes=-256", 1000L).orElseThrow();
        assertThat(range.start()).isEqualTo(744L);
        assertThat(range.end()).isEqualTo(999L);
        assertThat(range.contentLength()).isEqualTo(256L);
    }

    @Test
    void rejectsOutOfBoundsAndMalformedRanges() {
        assertThatThrownBy(() -> parser.parse("bytes=1000-2000", 1000L))
                .isInstanceOf(RangeNotSatisfiableException.class);
        assertThatThrownBy(() -> parser.parse("bytes=500-100", 1000L))
                .isInstanceOf(RangeNotSatisfiableException.class);
        assertThatThrownBy(() -> parser.parse("items=0-100", 1000L))
                .isInstanceOf(RangeNotSatisfiableException.class);
        assertThatThrownBy(() -> parser.parse("bytes=0-10", 0L))
                .isInstanceOf(RangeNotSatisfiableException.class);
    }
}
